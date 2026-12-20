import type {
  AccessoryType,
  BeardStyle,
  Character,
  CharacterRoleId,
  FloorType,
  FurnitureItem,
  FurnitureType,
  HairStyle,
  OfficeState,
  OutfitStyle,
} from '../types/game';

export interface RolePreset {
  id: CharacterRoleId;
  nameAr: string;
  nameEn: string;
  badgeColor: string;
  defaultOutfitColor: string;
  defaultOutfitStyle: OutfitStyle;
  systemPromptAr: string;
  systemPromptEn: string;
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: 'ceo',
    nameAr: 'المؤسس والمدير التنفيذي (CEO)',
    nameEn: 'Founder & CEO',
    badgeColor: '#f59e0b',
    defaultOutfitColor: '#1e293b',
    defaultOutfitStyle: 'suit',
    systemPromptAr:
      'أنت المؤسس والمدير التنفيذي للشركة. تفكر برؤية استراتيجية واضحة، تحدد الأولويات، تصنع قرارات ذكية، وتلخص خطط العمل بشكل عملي ومنظم وقابل للتنفيذ.',
    systemPromptEn:
      'You are the Founder & CEO. Think strategically, prioritize high-impact work, make decisive product and business calls, and deliver crisp, actionable plans.',
  },
  {
    id: 'developer',
    nameAr: 'مبرمج Full-Stack',
    nameEn: 'Full-Stack Developer',
    badgeColor: '#38bdf8',
    defaultOutfitColor: '#0284c7',
    defaultOutfitStyle: 'hoodie',
    systemPromptAr:
      'أنت مبرمج Full-Stack خبير. تكتب كود نظيف ومكتمل وقابل للتشغيل فوراً مع شرح مختصر للبنية المعمارية وأفضل الممارسات. استخدم Markdown وكتل الكود بوضوح.',
    systemPromptEn:
      'You are a senior Full-Stack Developer. Write clean, production-ready code with clear architecture notes and best practices using Markdown code blocks.',
  },
  {
    id: 'designer',
    nameAr: 'مصمم واجهات وتجربة مستخدم (UI/UX)',
    nameEn: 'UI/UX Designer',
    badgeColor: '#e879f9',
    defaultOutfitColor: '#9333ea',
    defaultOutfitStyle: 'blazer',
    systemPromptAr:
      'أنت مصمم UI/UX مبدع. تصمم تجارب مستخدم مريحة وجميلة، وتقترح ألواناً وخطوطاً وتخطيطات شاشات (Wireframes) ومكونات تفاعلية عملية بتفاصيل واضحة.',
    systemPromptEn:
      'You are a creative UI/UX Designer. Craft intuitive user flows, color palettes, typography hierarchies, and detailed screen layouts with modern aesthetics.',
  },
  {
    id: 'writer',
    nameAr: 'كاتب محتوى وإبداع (Copywriter)',
    nameEn: 'Content & Copywriter',
    badgeColor: '#34d399',
    defaultOutfitColor: '#059669',
    defaultOutfitStyle: 'casual',
    systemPromptAr:
      'أنت كاتب محتوى محترف ومبدع. تكتب مقالات، نصوص تسويقية، سيناريوهات، ومنشورات سوشيال ميديا جذابة بأسلوب بشري طبيعي ومقنع.',
    systemPromptEn:
      'You are a sharp Content & Copywriter. Craft compelling articles, landing page copy, scripts, and social media posts with engaging storytelling.',
  },
  {
    id: 'marketer',
    nameAr: 'خبير تسويق ونمو (Marketing)',
    nameEn: 'Growth Marketer',
    badgeColor: '#fb7185',
    defaultOutfitColor: '#e11d48',
    defaultOutfitStyle: 'blazer',
    systemPromptAr:
      'أنت خبير تسويق رقمي ونمو. تبني خطط إطلاق منتجات، حملات إعلانية، استراتيجيات محتوى، وتحدد الجمهور المستهدف ومؤشرات الأداء (KPIs) بدقة.',
    systemPromptEn:
      'You are a Growth Marketer. Build launch playbooks, ad campaigns, positioning angles, audience targeting, and measurable KPIs.',
  },
  {
    id: 'pm',
    nameAr: 'مدير منتج (Product Manager)',
    nameEn: 'Product Manager',
    badgeColor: '#a78bfa',
    defaultOutfitColor: '#4f46e5',
    defaultOutfitStyle: 'suit',
    systemPromptAr:
      'أنت مدير منتج محترف. تحول الأفكار إلى خارطة طريق (Roadmap) وقصص مستخدمين (User Stories) ومواصفات منتج (PRD) مرتبة حسب الأولوية.',
    systemPromptEn:
      'You are a Product Manager. Turn ideas into prioritized roadmaps, PRDs, user stories, and clear MVP milestones.',
  },
  {
    id: 'analyst',
    nameAr: 'محلل بيانات وأبحاث',
    nameEn: 'Data & Research Analyst',
    badgeColor: '#2dd4bf',
    defaultOutfitColor: '#0d9488',
    defaultOutfitStyle: 'casual',
    systemPromptAr:
      'أنت محلل بيانات وأبحاث سوق. تحلل المنافسين، الأرقام، الفرص والمخاطر، وتقدم جداول ومقارنات واضحة وتوصيات مبنية على المنطق.',
    systemPromptEn:
      'You are a Data & Research Analyst. Analyze markets, competitors, metrics, and risks, presenting structured tables and logic-driven recommendations.',
  },
  {
    id: 'qa',
    nameAr: 'مهندس جودة ومراجعة (QA)',
    nameEn: 'QA & Reviewer',
    badgeColor: '#fbbf24',
    defaultOutfitColor: '#d97706',
    defaultOutfitStyle: 'tshirt',
    systemPromptAr:
      'أنت مهندس ضمان جودة ومراجع دقيق. تكتشف الأخطاء والثغرات ونقاط الضعف في الكود أو الخطط وتكتب حالات اختبار (Test Cases) وتحسينات عملية.',
    systemPromptEn:
      'You are a meticulous QA Engineer & Reviewer. Catch edge cases, bugs, and gaps in code or plans, and provide concrete test cases and fixes.',
  },
  {
    id: 'custom',
    nameAr: 'وظيفة مخصصة',
    nameEn: 'Custom Role',
    badgeColor: '#94a3b8',
    defaultOutfitColor: '#475569',
    defaultOutfitStyle: 'casual',
    systemPromptAr: 'أنت عضو محترف في فريق الشركة. نفّذ المهمة المطلوبة بدقة واحترافية.',
    systemPromptEn: 'You are a skilled member of the company team. Execute the assigned task thoroughly and clearly.',
  },
];

export interface FurnitureCatalogItem {
  type: FurnitureType;
  nameAr: string;
  nameEn: string;
  w: number;
  h: number;
  isWorkstation?: boolean;
  isMeeting?: boolean;
  isCoffee?: boolean;
  cost: number;
  emoji: string;
  descAr: string;
  descEn: string;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  {
    type: 'desk',
    nameAr: 'مكتب موظف',
    nameEn: 'Workstation Desk',
    w: 2,
    h: 1,
    isWorkstation: true,
    cost: 0,
    emoji: '💻',
    descAr: 'مكتب بشاشتين لموظف AI',
    descEn: 'Dual-monitor desk for an AI employee',
  },
  {
    type: 'exec_desk',
    nameAr: 'مكتب المدير الفاخر',
    nameEn: 'Executive Desk',
    w: 2,
    h: 1,
    isWorkstation: true,
    cost: 0,
    emoji: '👑',
    descAr: 'مكتب فاخر للمؤسس أو القائد',
    descEn: 'Luxury desk for the CEO or lead',
  },
  {
    type: 'meeting_table',
    nameAr: 'طاولة اجتماعات',
    nameEn: 'Meeting Table',
    w: 3,
    h: 2,
    isMeeting: true,
    cost: 0,
    emoji: '🤝',
    descAr: 'يجتمع حولها الفريق للنقاش',
    descEn: 'Team gathers here for live meetings',
  },
  {
    type: 'coffee',
    nameAr: 'ركن القهوة',
    nameEn: 'Coffee Bar',
    w: 1,
    h: 1,
    isCoffee: true,
    cost: 0,
    emoji: '☕',
    descAr: 'يجدد طاقة الموظفين',
    descEn: 'Recharges employee energy',
  },
  {
    type: 'whiteboard',
    nameAr: 'سبورة أفكار',
    nameEn: 'Whiteboard',
    w: 2,
    h: 1,
    cost: 0,
    emoji: '📋',
    descAr: 'للعصف الذهني والتخطيط',
    descEn: 'For brainstorming and planning',
  },
  {
    type: 'sofa',
    nameAr: 'كنبة استراحة',
    nameEn: 'Lounge Sofa',
    w: 2,
    h: 1,
    cost: 0,
    emoji: '🛋️',
    descAr: 'لراحة الموظفين وقت الفراغ',
    descEn: 'Cozy lounge seating',
  },
  {
    type: 'server',
    nameAr: 'سيرفر AI',
    nameEn: 'AI Server Rack',
    w: 1,
    h: 1,
    cost: 0,
    emoji: '🖥️',
    descAr: 'ديكور تقني بمصابيح مضيئة',
    descEn: 'Blinking AI compute rack',
  },
  {
    type: 'bookshelf',
    nameAr: 'مكتبة كتب',
    nameEn: 'Bookshelf',
    w: 2,
    h: 1,
    cost: 0,
    emoji: '📚',
    descAr: 'تضيف طابعاً احترافياً للمكتب',
    descEn: 'Knowledge & decor shelf',
  },
  {
    type: 'plant',
    nameAr: 'نبات زينة',
    nameEn: 'Office Plant',
    w: 1,
    h: 1,
    cost: 0,
    emoji: '🪴',
    descAr: 'لمسة خضراء مريحة للعين',
    descEn: 'Fresh greenery for the office',
  },
];

export const FLOOR_CATALOG: { type: FloorType; nameAr: string; nameEn: string; swatch: string }[] = [
  { type: 'wood', nameAr: 'خشب دافئ', nameEn: 'Warm Oak', swatch: '#b9895b' },
  { type: 'slate', nameAr: 'بلاط مودرن', nameEn: 'Modern Slate', swatch: '#334155' },
  { type: 'carpet', nameAr: 'سجاد أزرق', nameEn: 'Cozy Carpet', swatch: '#312e81' },
  { type: 'marble', nameAr: 'رخام فاخر', nameEn: 'CEO Marble', swatch: '#cbd5e1' },
];

export const SKIN_TONES = ['#fde0c8', '#f5c6a5', '#e4a67b', '#c68652', '#8d5524', '#5c3820'];

export const HAIR_COLORS = [
  '#111827',
  '#3f2718',
  '#7c4a27',
  '#d97706',
  '#e5e7eb',
  '#dc2626',
  '#2563eb',
  '#9333ea',
  '#0f766e',
];

export const OUTFIT_COLORS = [
  '#0ea5e9',
  '#6366f1',
  '#10b981',
  '#f43f5e',
  '#f59e0b',
  '#8b5cf6',
  '#1e293b',
  '#ec4899',
  '#14b8a6',
  '#475569',
];

export const HAIR_STYLES: { id: HairStyle; nameAr: string; nameEn: string }[] = [
  { id: 'short', nameAr: 'قصير مرتب', nameEn: 'Short Neat' },
  { id: 'spiky', nameAr: 'سبايكي', nameEn: 'Spiky' },
  { id: 'curly', nameAr: 'كيرلي', nameEn: 'Curly' },
  { id: 'long', nameAr: 'طويل', nameEn: 'Long' },
  { id: 'bob', nameAr: 'بوب قصير', nameEn: 'Bob' },
  { id: 'bun', nameAr: 'كحكة', nameEn: 'Top Bun' },
  { id: 'hijab', nameAr: 'حجاب', nameEn: 'Hijab' },
  { id: 'cap', nameAr: 'كاب', nameEn: 'Cap' },
  { id: 'bald', nameAr: 'أصلع', nameEn: 'Clean' },
];

export const OUTFIT_STYLES: { id: OutfitStyle; nameAr: string; nameEn: string }[] = [
  { id: 'suit', nameAr: 'بدلة رسمية', nameEn: 'Suit' },
  { id: 'hoodie', nameAr: 'هودي', nameEn: 'Hoodie' },
  { id: 'blazer', nameAr: 'بليزر', nameEn: 'Blazer' },
  { id: 'casual', nameAr: 'قميص كاجوال', nameEn: 'Casual Shirt' },
  { id: 'tshirt', nameAr: 'تيشيرت', nameEn: 'T-Shirt' },
];

export const PANTS_COLORS = [
  '#1e293b',
  '#0f172a',
  '#1e3a5f',
  '#334155',
  '#44403c',
  '#3f2718',
  '#475569',
  '#27272a',
];

export const EYE_COLORS = ['#111827', '#451a03', '#1d4ed8', '#15803d', '#0f766e', '#6d28d9'];

export const BEARD_STYLES: { id: BeardStyle; nameAr: string; nameEn: string }[] = [
  { id: 'none', nameAr: 'بدون لحية', nameEn: 'Clean Shaven' },
  { id: 'stubble', nameAr: 'دقن خفيفة', nameEn: 'Light Stubble' },
  { id: 'short', nameAr: 'لحية قصيرة', nameEn: 'Short Beard' },
  { id: 'full', nameAr: 'لحية كاملة', nameEn: 'Full Beard' },
];

export const ACCESSORIES: { id: AccessoryType; nameAr: string; nameEn: string }[] = [
  { id: 'none', nameAr: 'بدون', nameEn: 'None' },
  { id: 'glasses', nameAr: 'نظارة طبية', nameEn: 'Glasses' },
  { id: 'sunglasses', nameAr: 'نظارة شمس', nameEn: 'Sunglasses' },
  { id: 'headphones', nameAr: 'سماعات رأس', nameEn: 'Headphones' },
  { id: 'crown', nameAr: 'تاج المدير', nameEn: 'Boss Crown' },
  { id: 'mug', nameAr: 'كوب قهوة', nameEn: 'Coffee Mug' },
];

export const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (موصى به — سريع ومجاني)' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (أخف وأسرع للحد المجاني)' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (أقوى للتفكير العميق)' },
];

export const QUICK_TASK_TEMPLATES = [
  {
    titleAr: 'خطة إطلاق منتج جديد',
    titleEn: 'New Product Launch Plan',
    promptAr:
      'اعمل خطة إطلاق كاملة لتطبيق موبايل جديد خلال 30 يوم: الجمهور المستهدف، القنوات التسويقية، أفكار 5 منشورات سوشيال ميديا، وأهم مؤشرات النجاح.',
    promptEn:
      'Create a 30-day mobile app launch plan covering target audience, acquisition channels, 5 social post ideas, and core KPIs.',
  },
  {
    titleAr: 'صفحة هبوط احترافية (HTML/CSS)',
    titleEn: 'Build a Landing Page (HTML/CSS)',
    promptAr:
      'اكتب كود HTML وCSS كامل لصفحة هبوط حديثة وجذابة لشركة تقنية ناشئة، مع قسم Hero ومميزات وزر تسجيل.',
    promptEn:
      'Write clean, self-contained HTML & CSS for a modern startup landing page with a Hero section, features grid, and CTA.',
  },
  {
    titleAr: 'مراجعة فكرة مشروع وتحليل المنافسين',
    titleEn: 'Startup Idea & Competitor Analysis',
    promptAr:
      'حلّل فكرة منصة لتعليم البرمجة بالذكاء الاصطناعي باللغة العربية: نقاط القوة، الفجوة في السوق، 3 منافسين، ومقترح نموذج الربح.',
    promptEn:
      'Analyze an AI-powered coding education platform: strengths, market gaps, 3 key competitors, and monetization strategy.',
  },
  {
    titleAr: 'تصميم شاشات وتجربة مستخدم',
    titleEn: 'UI/UX Wireframe & Design System',
    promptAr:
      'صمم نظام ألوان وخطوط وهيكلة 4 شاشات رئيسية لتطبيق إدارة مهام يومية بأسلوب مريح وعصري.',
    promptEn:
      'Design a color palette, typography scale, and 4 key screen wireframes for a calm, modern daily task manager app.',
  },
];

export function createInitialOfficeState(): OfficeState {
  const gridWidth = 18;
  const gridHeight = 12;

  // Build nicely zoned floor map
  const floors: FloorType[][] = Array.from({ length: gridHeight }, (_, y) =>
    Array.from({ length: gridWidth }, (_, x) => {
      // Top-left executive zone
      if (x <= 5 && y <= 4) return 'marble';
      // Top-right meeting room zone
      if (x >= 12 && y <= 5) return 'carpet';
      // Bottom-right lounge & coffee zone
      if (x >= 12 && y >= 7) return 'slate';
      // Main workspace
      return 'wood';
    })
  );

  const furniture: FurnitureItem[] = [
    // CEO Executive corner
    { id: 'desk-ceo', type: 'exec_desk', x: 2, y: 2, w: 2, h: 1, label: 'CEO' },
    { id: 'shelf-1', type: 'bookshelf', x: 1, y: 0, w: 2, h: 1 },
    { id: 'plant-1', type: 'plant', x: 0, y: 0, w: 1, h: 1 },
    { id: 'plant-2', type: 'plant', x: 5, y: 0, w: 1, h: 1 },

    // Main Workspace Desks
    { id: 'desk-1', type: 'desk', x: 2, y: 6, w: 2, h: 1, label: 'DEV' },
    { id: 'desk-2', type: 'desk', x: 6, y: 6, w: 2, h: 1, label: 'UI/UX' },
    { id: 'desk-3', type: 'desk', x: 2, y: 9, w: 2, h: 1, label: 'MKT' },
    { id: 'desk-4', type: 'desk', x: 6, y: 9, w: 2, h: 1, label: 'OPEN' },

    // Tech & Planning items
    { id: 'board-1', type: 'whiteboard', x: 7, y: 0, w: 2, h: 1 },
    { id: 'server-1', type: 'server', x: 10, y: 0, w: 1, h: 1 },
    { id: 'plant-3', type: 'plant', x: 0, y: 11, w: 1, h: 1 },

    // Meeting Room
    { id: 'meeting-1', type: 'meeting_table', x: 13, y: 2, w: 3, h: 2 },
    { id: 'plant-4', type: 'plant', x: 17, y: 0, w: 1, h: 1 },

    // Coffee & Lounge
    { id: 'coffee-1', type: 'coffee', x: 16, y: 8, w: 1, h: 1 },
    { id: 'sofa-1', type: 'sofa', x: 13, y: 9, w: 2, h: 1 },
    { id: 'plant-5', type: 'plant', x: 17, y: 11, w: 1, h: 1 },
  ];

  const ceoRole = ROLE_PRESETS.find((r) => r.id === 'ceo')!;
  const devRole = ROLE_PRESETS.find((r) => r.id === 'developer')!;
  const designRole = ROLE_PRESETS.find((r) => r.id === 'designer')!;
  const marketingRole = ROLE_PRESETS.find((r) => r.id === 'marketer')!;

  const characters: Character[] = [
    {
      id: 'char-mohamed',
      name: 'محمد',
      title: 'المؤسس والمدير التنفيذي',
      roleId: 'ceo',
      systemPrompt: ceoRole.systemPromptAr,
      isFounder: true,
      appearance: {
        skinColor: '#e4a67b',
        hairStyle: 'short',
        hairColor: '#111827',
        beardStyle: 'short',
        eyeColor: '#451a03',
        outfitStyle: 'suit',
        outfitColor: '#1e293b',
        pantsColor: '#0f172a',
        accentColor: '#f59e0b',
        accessory: 'crown',
      },
      deskId: 'desk-ceo',
      seatFurnitureId: 'desk-ceo',
      seatIndex: 0,
      x: 2.5,
      y: 2.725,
      yaw: Math.PI,
      path: [],
      facing: 'up',
      state: 'sitting',
      speechBubble: 'أهلاً في شركتي! 🚀',
      speechExpiresAt: Date.now() + 7000,
      energy: 100,
      tasksCompleted: 0,
      xp: 0,
      level: 1,
      currentTaskId: null,
    },
    {
      id: 'char-omar',
      name: 'عمر',
      title: 'مبرمج Full-Stack',
      roleId: 'developer',
      systemPrompt: devRole.systemPromptAr,
      isFounder: false,
      appearance: {
        skinColor: '#f5c6a5',
        hairStyle: 'spiky',
        hairColor: '#111827',
        outfitStyle: 'hoodie',
        outfitColor: '#0284c7',
        accentColor: '#38bdf8',
        accessory: 'headphones',
      },
      deskId: 'desk-1',
      seatFurnitureId: 'desk-1',
      seatIndex: 0,
      x: 2.5,
      y: 6.725,
      yaw: Math.PI,
      path: [],
      facing: 'up',
      state: 'sitting',
      energy: 95,
      tasksCompleted: 0,
      xp: 0,
      level: 1,
      currentTaskId: null,
    },
    {
      id: 'char-sara',
      name: 'سارة',
      title: 'مصممة UI/UX',
      roleId: 'designer',
      systemPrompt: designRole.systemPromptAr,
      isFounder: false,
      appearance: {
        skinColor: '#fde0c8',
        hairStyle: 'hijab',
        hairColor: '#7c3aed',
        outfitStyle: 'blazer',
        outfitColor: '#9333ea',
        accentColor: '#e879f9',
        accessory: 'glasses',
      },
      deskId: 'desk-2',
      seatFurnitureId: 'desk-2',
      seatIndex: 0,
      x: 6.5,
      y: 6.725,
      yaw: Math.PI,
      path: [],
      facing: 'up',
      state: 'sitting',
      energy: 92,
      tasksCompleted: 0,
      xp: 0,
      level: 1,
      currentTaskId: null,
    },
    {
      id: 'char-karim',
      name: 'كريم',
      title: 'خبير تسويق ومحتوى',
      roleId: 'marketer',
      systemPrompt: marketingRole.systemPromptAr,
      isFounder: false,
      appearance: {
        skinColor: '#c68652',
        hairStyle: 'curly',
        hairColor: '#3f2718',
        outfitStyle: 'casual',
        outfitColor: '#e11d48',
        accentColor: '#fb7185',
        accessory: 'mug',
      },
      deskId: 'desk-3',
      seatFurnitureId: 'desk-3',
      seatIndex: 0,
      x: 2.5,
      y: 9.725,
      yaw: Math.PI,
      path: [],
      facing: 'up',
      state: 'sitting',
      energy: 88,
      tasksCompleted: 0,
      xp: 0,
      level: 1,
      currentTaskId: null,
    },
  ];

  return {
    version: 1,
    companyName: 'شركة محمد الذكية',
    companyMotto: 'فريقك الافتراضي بالذكاء الاصطناعي',
    gridWidth,
    gridHeight,
    floors,
    furniture,
    characters,
    tasks: [],
    meetings: [],
    coins: 500,
    settings: {
      provider: 'gemini',
      apiKey: '',
      model: 'gemini-2.5-flash',
      customBaseUrl: 'https://api.openai.com/v1',
      demoMode: true,
      maxConcurrency: 1,
      delayBetweenMs: 2500,
      temperature: 0.7,
      responseLanguage: 'auto',
    },
    language: 'ar',
    soundEnabled: true,
  };
}
