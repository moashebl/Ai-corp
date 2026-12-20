import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import type { AISettings, Language, OfficeState } from '../types/game';
import { GEMINI_MODELS } from '../data/presets';
import { testAIConnection } from '../services/gemini';
import { t } from '../i18n/translations';

interface ApiSettingsModalProps {
  state: OfficeState;
  onClose: () => void;
  onSaveSettings: (settings: AISettings, companyName: string, companyMotto: string) => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
  onResetCompany: () => void;
}

export const ApiSettingsModal: React.FC<ApiSettingsModalProps> = ({
  state,
  onClose,
  onSaveSettings,
  onExportJson,
  onImportJson,
  onResetCompany,
}) => {
  const lang: Language = state.language;
  const [tab, setTab] = useState<'ai' | 'company'>('ai');
  const [settings, setSettings] = useState<AISettings>({ ...state.settings });
  const [companyName, setCompanyName] = useState(state.companyName);
  const [companyMotto, setCompanyMotto] = useState(state.companyMotto);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleKeyChange = (val: string) => {
    setSettings((prev) => ({
      ...prev,
      apiKey: val,
      // Automatically turn off demo mode when user pastes a key
      demoMode: val.trim().length > 10 ? false : prev.demoMode,
    }));
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testAIConnection(settings, lang);
    setTestResult(res);
    setTesting(false);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onImportJson(String(reader.result));
      onClose();
    };
    reader.readAsText(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(settings, companyName.trim() || state.companyName, companyMotto.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
      <form
        onSubmit={handleSave}
        className="w-full max-w-2xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-white">{t(lang, 'apiModalTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-4">
          <div className="flex gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('ai')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'ai' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              {t(lang, 'aiTab')}
            </button>
            <button
              type="button"
              onClick={() => setTab('company')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'company' ? 'bg-indigo-500 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Building2 className="w-4 h-4" />
              {t(lang, 'companyTab')}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'ai' ? (
            <>
              {/* Security & Free Gemini Link */}
              <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 space-y-2">
                <div className="flex items-start gap-2 text-xs text-sky-200 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                  <span>{t(lang, 'apiKeyNotice')}</span>
                </div>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300 hover:text-amber-200 underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t(lang, 'getFreeGemini')}
                </a>
              </div>

              {/* Provider */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'providerLabel')}</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((p) => ({
                        ...p,
                        provider: 'gemini',
                        model: p.provider === 'gemini' ? p.model : 'gemini-2.5-flash',
                      }))
                    }
                    className={`p-3 rounded-xl border text-xs font-bold text-start transition cursor-pointer ${
                      settings.provider === 'gemini'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    ✨ {t(lang, 'providerGemini')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((p) => ({
                        ...p,
                        provider: 'openai_compatible',
                        model: p.provider === 'openai_compatible' ? p.model : 'llama-3.3-70b-versatile',
                        customBaseUrl: p.customBaseUrl || 'https://api.groq.com/openai/v1',
                      }))
                    }
                    className={`p-3 rounded-xl border text-xs font-bold text-start transition cursor-pointer ${
                      settings.provider === 'openai_compatible'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    🔌 {t(lang, 'providerOpenAI')}
                  </button>
                </div>
              </div>

              {/* API Key */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'apiKeyLabel')}</label>
                <div className="flex gap-2">
                  <div className="relative flex-1" dir="ltr">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={settings.apiKey}
                      onChange={(e) => handleKeyChange(e.target.value)}
                      placeholder={t(lang, 'apiKeyPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-3.5 pr-10 py-2.5 text-xs font-mono-code text-white focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((s) => !s)}
                      className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-white cursor-pointer"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={testing}
                    onClick={handleTest}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-300 flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    {testing ? t(lang, 'testingKey') : t(lang, 'testKeyBtn')}
                  </button>
                </div>
                {testResult && (
                  <div
                    className={`mt-2 p-2.5 rounded-xl text-xs font-semibold ${
                      testResult.ok
                        ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-500/15 border border-rose-500/40 text-rose-200'
                    }`}
                  >
                    {testResult.message}
                  </div>
                )}
              </div>

              {/* Model */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'modelLabel')}</label>
                  {settings.provider === 'gemini' ? (
                    <div className="space-y-1.5">
                      <select
                        value={GEMINI_MODELS.some((m) => m.id === settings.model) ? settings.model : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value !== '__custom__') {
                            setSettings((p) => ({ ...p, model: e.target.value }));
                          }
                        }}
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                      >
                        {GEMINI_MODELS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                        <option value="__custom__">Custom Model...</option>
                      </select>
                      <input
                        type="text"
                        dir="ltr"
                        value={settings.model}
                        onChange={(e) => setSettings((p) => ({ ...p, model: e.target.value }))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-[11px] font-mono-code text-slate-300"
                      />
                    </div>
                  ) : (
                    <input
                      type="text"
                      dir="ltr"
                      value={settings.model}
                      onChange={(e) => setSettings((p) => ({ ...p, model: e.target.value }))}
                      placeholder="llama-3.3-70b-versatile"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono-code text-white"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'responseLang')}</label>
                  <select
                    value={settings.responseLanguage}
                    onChange={(e) =>
                      setSettings((p) => ({
                        ...p,
                        responseLanguage: e.target.value as AISettings['responseLanguage'],
                      }))
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="auto">{t(lang, 'langAuto')}</option>
                    <option value="ar">{t(lang, 'langAr')}</option>
                    <option value="en">{t(lang, 'langEn')}</option>
                  </select>
                </div>
              </div>

              {settings.provider === 'openai_compatible' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'customBaseUrl')}</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={settings.customBaseUrl}
                    onChange={(e) => setSettings((p) => ({ ...p, customBaseUrl: e.target.value }))}
                    placeholder="https://api.groq.com/openai/v1"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono-code text-white"
                  />
                </div>
              )}

              {/* Demo Mode Toggle */}
              <label className="flex items-start gap-3 p-3 rounded-2xl bg-slate-950/70 border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.demoMode}
                  onChange={(e) => setSettings((p) => ({ ...p, demoMode: e.target.checked }))}
                  className="w-4 h-4 mt-0.5 accent-amber-400"
                />
                <div>
                  <div className="text-xs font-bold text-white">{t(lang, 'demoModeLabel')}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{t(lang, 'demoModeHint')}</div>
                </div>
              </label>

              {/* Smart Queue Rate-Limit Controls */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="text-xs font-extrabold text-emerald-400">{t(lang, 'rateLimitTitle')}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">
                      {t(lang, 'maxConcurrency')}: <strong className="text-white">{settings.maxConcurrency}</strong>
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={4}
                      value={settings.maxConcurrency}
                      onChange={(e) => setSettings((p) => ({ ...p, maxConcurrency: Number(e.target.value) }))}
                      className="w-full accent-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">
                      {t(lang, 'delaySeconds')}:{' '}
                      <strong className="text-white">{(settings.delayBetweenMs / 1000).toFixed(1)}s</strong>
                    </label>
                    <input
                      type="range"
                      min={500}
                      max={8000}
                      step={500}
                      value={settings.delayBetweenMs}
                      onChange={(e) => setSettings((p) => ({ ...p, delayBetweenMs: Number(e.target.value) }))}
                      className="w-full accent-emerald-400"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'companyNameLabel')}</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'companyMottoLabel')}</label>
                <input
                  type="text"
                  value={companyMotto}
                  onChange={(e) => setCompanyMotto(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onExportJson}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-300 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  {t(lang, 'exportJson')}
                </button>

                <label className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-emerald-300 flex items-center justify-center gap-2 transition cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{t(lang, 'importJson')}</span>
                  <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
                </label>
              </div>

              <div className="pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(t(lang, 'confirmReset'))) {
                      onResetCompany();
                      onClose();
                    }
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-300 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t(lang, 'resetCompany')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/60 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
          >
            {t(lang, 'cancel')}
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-sky-500 hover:from-emerald-400 hover:to-sky-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-lg transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t(lang, 'saveSettings')}
          </button>
        </div>
      </form>
    </div>
  );
};
