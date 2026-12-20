import type { AISettings, Character, Language } from '../types/game';

export interface AIResult {
  text: string;
  usedDemoMode: boolean;
  modelUsed: string;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildLanguageInstruction(settings: AISettings): string {
  if (settings.responseLanguage === 'ar') {
    return 'أجب دائماً باللغة العربية الواضحة والمنظمة.';
  }
  if (settings.responseLanguage === 'en') {
    return 'Always respond in clear, well-structured English.';
  }
  return 'Respond in the same language as the user task prompt (Arabic if Arabic, English if English).';
}

function generateDemoOutput(character: Character, prompt: string, lang: Language): string {
  const isArabic = /[\u0600-\u06FF]/.test(prompt) || lang === 'ar';
  if (isArabic) {
    return `### ✅ تقرير إنجاز المهمة — ${character.name} (${character.title})

> 💡 **ملاحظة:** هذه استجابة تجريبية (**Demo Mode**). لتشغيل ذكاء اصطناعي حقيقي بالكامل، اضغط على زر **مفتاح الـ AI** بالأعلى وأضف مفتاح **Gemini API Key** المجاني الخاص بك.

#### 📌 ملخص المهمة المستلمة:
> ${prompt}

#### 🚀 خطة التنفيذ المقترحة من ${character.name}:
1. **تحليل الهدف والجمهور:** تحديد المتطلبات الأساسية وتحويل الطلب إلى خطوات عملية قابلة للقياس.
2. **التصميم والتنفيذ السريع (MVP):**
   - بناء الهيكل الأساسي للمشروع بأعلى جودة وأقل تعقيد ممكن.
   - تقسيم العمل لمراحل واضحة مع مراجعة فورية لكل مخرَج.
3. **التحسين والإطلاق:**
   - اختبار تجربة المستخدم والتأكد من السرعة والاستقرار.
   - تجهيز خطة نشر ومتابعة للنتائج بعد الإطلاق.

\`\`\`json
{
  "employee": "${character.name}",
  "role": "${character.title}",
  "status": "ready_for_real_gemini_api",
  "nextStep": "أضف مفتاح Gemini المجاني لتحصل على كود ومحتوى وخطط حقيقية 100%"
}
\`\`\`
`;
  }

  return `### ✅ Task Deliverable — ${character.name} (${character.title})

> 💡 **Note:** This is a **Demo Mode** preview response. Click **AI API Key** in the top bar and paste your free **Gemini API Key** to run live AI reasoning!

#### 📌 Brief Received:
> ${prompt}

#### 🚀 Action Plan by ${character.name}:
1. **Discovery & Scope:** Break down the goal into concrete deliverables and milestones.
2. **Rapid Execution:**
   - Implement the core solution cleanly with modular structure.
   - Validate outputs against quality benchmarks.
3. **Review & Ship:**
   - Polish edge cases, prepare launch assets, and iterate from user feedback.

\`\`\`json
{
  "employee": "${character.name}",
  "role": "${character.title}",
  "mode": "demo",
  "tip": "Add your free Gemini API key to unlock live AI output!"
}
\`\`\`
`;
}

async function callGeminiAPI(
  settings: AISettings,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('لم يتم إدخال Gemini API Key بعد / Missing Gemini API Key');
  }

  const model = settings.model.trim() || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body = {
    system_instruction: {
      parts: [{ text: systemPrompt }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature: settings.temperature ?? 0.7,
      maxOutputTokens: 2048,
    },
  };

  let lastError = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      const data = await res.json();
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text ?? '')
          .join('')
          .trim() ?? '';
      if (!text) {
        throw new Error('استجابة فارغة من Gemini / Empty response from Gemini');
      }
      return text;
    }

    const errJson = await res.json().catch(() => null);
    lastError = errJson?.error?.message || `HTTP ${res.status} ${res.statusText}`;

    // Retry gracefully on rate limit (429) or temporary overload (503)
    if ((res.status === 429 || res.status === 503) && attempt < 2) {
      await sleep(3000 * (attempt + 1));
      continue;
    }
    break;
  }

  throw new Error(lastError || 'فشل الاتصال بـ Gemini API');
}

async function callOpenAICompatibleAPI(
  settings: AISettings,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('لم يتم إدخال API Key / Missing API Key');
  }
  const baseUrl = (settings.customBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const url = `${baseUrl}/chat/completions`;

  let lastError = '';
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: settings.model.trim() || 'gpt-4o-mini',
        temperature: settings.temperature ?? 0.7,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim() ?? '';
      if (!text) throw new Error('Empty response from AI provider');
      return text;
    }

    const errJson = await res.json().catch(() => null);
    lastError = errJson?.error?.message || `HTTP ${res.status} ${res.statusText}`;
    if ((res.status === 429 || res.status === 503) && attempt < 2) {
      await sleep(3000 * (attempt + 1));
      continue;
    }
    break;
  }

  throw new Error(lastError || 'AI request failed');
}

export async function runCharacterAI(
  settings: AISettings,
  character: Character,
  prompt: string,
  companyName: string,
  lang: Language,
  extraContext?: string
): Promise<AIResult> {
  const useDemo = settings.demoMode || !settings.apiKey.trim();
  if (useDemo) {
    await sleep(1800 + Math.random() * 1400);
    return {
      text: generateDemoOutput(character, prompt, lang),
      usedDemoMode: true,
      modelUsed: 'demo-simulator',
    };
  }

  const systemPrompt = [
    `You are ${character.name}, working as "${character.title}" at "${companyName}".`,
    character.systemPrompt,
    buildLanguageInstruction(settings),
    'Format your deliverable cleanly with Markdown headings, bullet points, or code blocks when helpful.',
  ].join('\n\n');

  const fullPrompt = extraContext
    ? `${prompt}\n\n---\nContext from previous teammate:\n${extraContext}`
    : prompt;

  const text =
    settings.provider === 'gemini'
      ? await callGeminiAPI(settings, systemPrompt, fullPrompt)
      : await callOpenAICompatibleAPI(settings, systemPrompt, fullPrompt);

  return {
    text,
    usedDemoMode: false,
    modelUsed: settings.model,
  };
}

export async function runMeetingTurnAI(
  settings: AISettings,
  character: Character,
  topic: string,
  previousTranscript: string,
  companyName: string,
  lang: Language
): Promise<string> {
  const useDemo = settings.demoMode || !settings.apiKey.trim();
  if (useDemo) {
    await sleep(1100 + Math.random() * 700);
    if (lang === 'ar') {
      return `من ناحية دوري كـ **${character.title}**، أرى أن مشروع "${topic}" يحتاج نركز أولاً على إطلاق نسخة أولية سريعة خلال أسبوعين، ثم نقيس تفاعل المستخدمين ونطوّر المميزات الأهم بناءً على البيانات الفعلية.`;
    }
    return `From my perspective as **${character.title}**, for "${topic}" we should ship a lean MVP first, validate with real users, and iterate quickly on the highest-impact features.`;
  }

  const systemPrompt = [
    `You are ${character.name}, "${character.title}" at "${companyName}", speaking in a live company team meeting.`,
    character.systemPrompt,
    buildLanguageInstruction(settings),
    'Keep your meeting contribution concise (3-5 crisp sentences or 3 bullet points), practical, and specific to your role. Build on what teammates already said without repeating them.',
  ].join('\n\n');

  const userPrompt = previousTranscript
    ? `Meeting Topic: ${topic}\n\nWhat teammates have said so far:\n${previousTranscript}\n\nNow share your role's perspective and concrete proposal.`
    : `Meeting Topic: ${topic}\n\nKick off the discussion from your role's perspective with concrete ideas.`;

  return settings.provider === 'gemini'
    ? await callGeminiAPI(settings, systemPrompt, userPrompt)
    : await callOpenAICompatibleAPI(settings, systemPrompt, userPrompt);
}

export async function runMeetingSummaryAI(
  settings: AISettings,
  topic: string,
  transcript: string,
  companyName: string,
  lang: Language
): Promise<string> {
  const useDemo = settings.demoMode || !settings.apiKey.trim();
  if (useDemo) {
    await sleep(1000);
    if (lang === 'ar') {
      return `### 📋 ملخص الاجتماع وخطة العمل\n- **الهدف:** ${topic}\n- **القرار:** البدء بنسخة MVP سريعة بتعاون جميع الأقسام المشاركة.\n- **الخطوات التالية:** توزيع المهام على الفريق مباشرة من زر "توزيع مهمة" ومتابعة المخرجات.`;
    }
    return `### 📋 Executive Action Plan\n- **Topic:** ${topic}\n- **Decision:** Launch a fast MVP across all participating roles.\n- **Next Steps:** Assign concrete tasks to each team member via "Assign Task".`;
  }

  const systemPrompt = [
    `You are the Executive Assistant at "${companyName}".`,
    buildLanguageInstruction(settings),
    'Summarize the team meeting into a crisp Action Plan with: 1) Key Decisions, 2) Action Items per Role, 3) Immediate Next Step.',
  ].join('\n\n');

  const userPrompt = `Meeting Topic: ${topic}\n\nFull Transcript:\n${transcript}`;

  return settings.provider === 'gemini'
    ? await callGeminiAPI(settings, systemPrompt, userPrompt)
    : await callOpenAICompatibleAPI(settings, systemPrompt, userPrompt);
}

export async function testAIConnection(
  settings: AISettings,
  lang: Language
): Promise<{ ok: boolean; message: string }> {
  if (!settings.apiKey.trim()) {
    return {
      ok: false,
      message: lang === 'ar' ? 'من فضلك أدخل الـ API Key أولاً.' : 'Please paste an API key first.',
    };
  }
  try {
    const testSettings: AISettings = { ...settings, demoMode: false };
    const reply =
      settings.provider === 'gemini'
        ? await callGeminiAPI(testSettings, 'Reply with OK and a 3-word greeting.', 'Ping!')
        : await callOpenAICompatibleAPI(testSettings, 'Reply with OK and a 3-word greeting.', 'Ping!');
    return {
      ok: true,
      message:
        lang === 'ar'
          ? `✅ الاتصال نجح! الموديل (${settings.model}) رد: "${reply.slice(0, 60)}"`
          : `✅ Connected! Model (${settings.model}) replied: "${reply.slice(0, 60)}"`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      message: lang === 'ar' ? `❌ فشل الاتصال: ${msg}` : `❌ Connection failed: ${msg}`,
    };
  }
}
