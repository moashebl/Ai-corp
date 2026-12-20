import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  GitBranch,
  Loader2,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { Character, Language, TaskItem } from '../types/game';
import { t } from '../i18n/translations';

interface OutputsDrawerProps {
  lang: Language;
  tasks: TaskItem[];
  characters: Character[];
  highlightTaskId?: string | null;
  onClose: () => void;
  onRetryTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onClearCompleted: () => void;
  onHandoffOutput: (task: TaskItem) => void;
}

function renderInlineFormatting(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono-code text-[11px]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function FormattedOutput({ content }: { content: string }) {
  const parts = content.split(/(```[\s\S]*?```)/g);
  return (
    <div className="space-y-2 text-xs sm:text-sm text-slate-200 leading-relaxed">
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const lines = part.slice(3, -3).split('\n');
          const langTag = lines[0]?.trim() || '';
          const code = lines.slice(1).join('\n');
          return (
            <div key={idx} className="rounded-xl overflow-hidden border border-slate-700/80 bg-slate-950" dir="ltr">
              {langTag && (
                <div className="px-3 py-1 bg-slate-800/80 text-[10px] font-mono-code text-sky-300 uppercase">
                  {langTag}
                </div>
              )}
              <pre className="p-3 overflow-x-auto text-xs font-mono-code text-emerald-200">{code}</pre>
            </div>
          );
        }

        const lines = part.split('\n');
        return (
          <div key={idx} className="space-y-1.5">
            {lines.map((rawLine, li) => {
              const line = rawLine.trim();
              if (!line) return <div key={li} className="h-1" />;
              if (line.startsWith('#### ')) {
                return (
                  <h4 key={li} className="text-xs sm:text-sm font-extrabold text-sky-300 pt-1">
                    {renderInlineFormatting(line.slice(5))}
                  </h4>
                );
              }
              if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
                const headingText = line.replace(/^#{1,3}\s+/, '');
                return (
                  <h3 key={li} className="text-sm sm:text-base font-extrabold text-white pt-1">
                    {renderInlineFormatting(headingText)}
                  </h3>
                );
              }
              if (line.startsWith('> ')) {
                return (
                  <blockquote
                    key={li}
                    className="border-s-2 border-amber-400/70 bg-amber-500/10 rounded-e-lg px-3 py-1.5 text-xs text-amber-100"
                  >
                    {renderInlineFormatting(line.slice(2))}
                  </blockquote>
                );
              }
              if (line.startsWith('- ') || line.startsWith('* ')) {
                return (
                  <div key={li} className="flex items-start gap-2 ps-1">
                    <span className="text-sky-400 font-bold">•</span>
                    <span>{renderInlineFormatting(line.slice(2))}</span>
                  </div>
                );
              }
              return (
                <p key={li} className="break-words">
                  {renderInlineFormatting(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export const OutputsDrawer: React.FC<OutputsDrawerProps> = ({
  lang,
  tasks,
  characters,
  highlightTaskId,
  onClose,
  onRetryTask,
  onDeleteTask,
  onClearCompleted,
  onHandoffOutput,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sorted = [...tasks].sort((a, b) => b.createdAt - a.createdAt);
  const filtered = sorted.filter((tk) => {
    if (filter === 'active') return tk.status === 'running' || tk.status === 'queued';
    if (filter === 'completed') return tk.status === 'completed';
    return true;
  });

  const handleCopy = (task: TaskItem) => {
    if (!task.output) return;
    navigator.clipboard.writeText(task.output).catch(() => {});
    setCopiedId(task.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDownload = (task: TaskItem) => {
    if (!task.output) return;
    const blob = new Blob([`# ${task.title}\n\n${task.output}`], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${task.title.replace(/[^\w\u0600-\u06FF-]+/g, '_').slice(0, 40) || 'output'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-2xl h-full bg-slate-900 border-s border-slate-700/80 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">{t(lang, 'outputsTitle')}</h2>
              <p className="text-[11px] text-slate-400">{t(lang, 'queueInfo')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter bar */}
        <div className="px-5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {(['all', 'active', 'completed'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  filter === tab ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {tab === 'all'
                  ? t(lang, 'allTasks')
                  : tab === 'active'
                    ? t(lang, 'runningTab')
                    : t(lang, 'completedTab')}
              </button>
            ))}
          </div>

          {tasks.some((tk) => tk.status === 'completed') && (
            <button
              onClick={onClearCompleted}
              className="text-xs text-slate-400 hover:text-rose-400 font-bold transition cursor-pointer"
            >
              {t(lang, 'clearCompleted')}
            </button>
          )}
        </div>

        {/* Task List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {filtered.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center text-slate-400 border border-dashed border-slate-800 rounded-2xl p-6">
              <FileText className="w-9 h-9 text-slate-600 mb-2" />
              <p className="text-sm font-semibold">{t(lang, 'emptyTasks')}</p>
            </div>
          ) : (
            filtered.map((task) => {
              const emp = characters.find((c) => c.id === task.assigneeId);
              const nextEmp = task.nextAssigneeId
                ? characters.find((c) => c.id === task.nextAssigneeId)
                : null;
              const isHighlighted = highlightTaskId === task.id;

              return (
                <div
                  key={task.id}
                  className={`rounded-2xl border p-4 space-y-3 transition ${
                    isHighlighted
                      ? 'bg-slate-800/90 border-sky-400 shadow-lg shadow-sky-500/15'
                      : 'bg-slate-950/70 border-slate-800'
                  }`}
                >
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {task.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                        {task.status === 'running' && <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />}
                        {task.status === 'queued' && <Clock className="w-4 h-4 text-amber-400 shrink-0" />}
                        {task.status === 'failed' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                        <h3 className="text-sm font-extrabold text-white">{task.title}</h3>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2 flex-wrap">
                        <span className="text-sky-400 font-bold">
                          {emp ? `${emp.name} (${emp.title})` : 'Employee'}
                        </span>
                        {nextEmp && (
                          <span className="text-purple-300 flex items-center gap-1">
                            <GitBranch className="w-3 h-3" /> → {nextEmp.name}
                          </span>
                        )}
                        {task.modelUsed && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono-code text-slate-300">
                            {task.modelUsed}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => onDeleteTask(task.id)}
                      title={t(lang, 'deleteTask')}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Prompt Preview */}
                  <div className="text-xs text-slate-400 bg-slate-900/90 border border-slate-800/80 rounded-xl px-3 py-2">
                    {task.prompt}
                  </div>

                  {/* Output or Error */}
                  {task.output && (
                    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 max-h-[380px] overflow-y-auto">
                      <FormattedOutput content={task.output} />
                    </div>
                  )}

                  {task.error && (
                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-center justify-between gap-2">
                      <span>{task.error}</span>
                      <button
                        onClick={() => onRetryTask(task.id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500 text-white font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {t(lang, 'retryTask')}
                      </button>
                    </div>
                  )}

                  {/* Actions */}
                  {task.output && (
                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      <button
                        onClick={() => handleCopy(task)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedId === task.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            {t(lang, 'copied')}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-sky-400" />
                            {t(lang, 'copyOutput')}
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handleDownload(task)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-400" />
                        {t(lang, 'downloadMd')}
                      </button>

                      <button
                        onClick={() => onHandoffOutput(task)}
                        className="px-3 py-1.5 rounded-xl bg-purple-600/25 hover:bg-purple-600/40 border border-purple-500/40 text-xs font-bold text-purple-200 flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                        {t(lang, 'handoffTo')}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
