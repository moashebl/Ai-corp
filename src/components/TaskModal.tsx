import React, { useState } from 'react';
import { GitBranch, Sparkles, X, Zap } from 'lucide-react';
import type { Character, Language } from '../types/game';
import { QUICK_TASK_TEMPLATES } from '../data/presets';
import { t } from '../i18n/translations';

interface TaskModalProps {
  lang: Language;
  characters: Character[];
  defaultAssigneeId?: string | null;
  prefillPrompt?: string;
  prefillTitle?: string;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    prompt: string;
    assigneeId: string;
    nextAssigneeId?: string | null;
    nextPromptTemplate?: string;
  }) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  lang,
  characters,
  defaultAssigneeId,
  prefillPrompt = '',
  prefillTitle = '',
  onClose,
  onSubmit,
}) => {
  const [assigneeId, setAssigneeId] = useState(
    defaultAssigneeId || characters[0]?.id || ''
  );
  const [title, setTitle] = useState(prefillTitle);
  const [prompt, setPrompt] = useState(prefillPrompt);
  const [enablePipeline, setEnablePipeline] = useState(false);
  const [nextAssigneeId, setNextAssigneeId] = useState(
    characters.find((c) => c.id !== (defaultAssigneeId || characters[0]?.id))?.id || ''
  );
  const [nextPromptTemplate, setNextPromptTemplate] = useState(
    lang === 'ar'
      ? 'راجع مخرجات زميلك السابقة وحسّنها أو نفّذ الخطوة التالية من تخصصك.'
      : 'Review your teammate output above and build the next deliverable from your role.'
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigneeId || !prompt.trim()) return;
    onSubmit({
      title: title.trim() || prompt.trim().slice(0, 42),
      prompt: prompt.trim(),
      assigneeId,
      nextAssigneeId: enablePipeline && nextAssigneeId ? nextAssigneeId : null,
      nextPromptTemplate: enablePipeline ? nextPromptTemplate.trim() : undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
      <form
        onSubmit={handleFormSubmit}
        className="w-full max-w-xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Zap className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-white">{t(lang, 'newTaskTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Quick Templates */}
          <div>
            <div className="text-xs font-bold text-slate-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              {t(lang, 'quickTemplates')}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TASK_TEMPLATES.map((tpl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setTitle(lang === 'ar' ? tpl.titleAr : tpl.titleEn);
                    setPrompt(lang === 'ar' ? tpl.promptAr : tpl.promptEn);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 transition cursor-pointer"
                >
                  ⚡ {lang === 'ar' ? tpl.titleAr : tpl.titleEn}
                </button>
              ))}
            </div>
          </div>

          {/* Assignee */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'taskAssignee')}</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {characters.map((ch) => (
                <button
                  type="button"
                  key={ch.id}
                  onClick={() => setAssigneeId(ch.id)}
                  className={`p-2.5 rounded-xl border text-start transition cursor-pointer ${
                    assigneeId === ch.id
                      ? 'bg-sky-500/20 border-sky-400 text-white'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-extrabold truncate">
                    {ch.isFounder ? '👑 ' : ''}
                    {ch.name}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{ch.title}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Task Title */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'taskTitleLabel')}</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t(lang, 'taskTitlePlaceholder')}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* Prompt */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'taskPromptLabel')}</label>
            <textarea
              required
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t(lang, 'taskPromptPlaceholder')}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white leading-relaxed focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* Multi-agent Pipeline Handoff */}
          {characters.length >= 2 && (
            <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/30 space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enablePipeline}
                  onChange={(e) => setEnablePipeline(e.target.checked)}
                  className="w-4 h-4 accent-purple-400"
                />
                <GitBranch className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-bold text-purple-200">{t(lang, 'enablePipeline')}</span>
              </label>

              {enablePipeline && (
                <div className="space-y-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      {t(lang, 'nextAssignee')}
                    </label>
                    <select
                      value={nextAssigneeId}
                      onChange={(e) => setNextAssigneeId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-400"
                    >
                      {characters
                        .filter((c) => c.id !== assigneeId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} — {c.title}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      {t(lang, 'nextPromptLabel')}
                    </label>
                    <input
                      type="text"
                      value={nextPromptTemplate}
                      onChange={(e) => setNextPromptTemplate(e.target.value)}
                      placeholder={t(lang, 'nextPromptPlaceholder')}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-400"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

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
            disabled={!assigneeId || !prompt.trim()}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-sky-500/20 transition cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            {t(lang, 'startTaskBtn')}
          </button>
        </div>
      </form>
    </div>
  );
};
