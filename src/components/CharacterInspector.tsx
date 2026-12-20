import React from 'react';
import {
  CheckCircle2,
  Coffee,
  Crown,
  Edit3,
  Gamepad2,
  Laptop,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { Character, FurnitureItem, Language, TaskItem } from '../types/game';
import { CharacterPreview3D } from './CharacterPreview3D';
import { t } from '../i18n/translations';

interface CharacterInspectorProps {
  character: Character;
  desks: FurnitureItem[];
  allCharacters: Character[];
  tasks: TaskItem[];
  lang: Language;
  onClose: () => void;
  onAssignTask: (charId: string) => void;
  onEdit: (char: Character) => void;
  onDelete: (charId: string) => void;
  onSendCoffee: (charId: string) => void;
  onWalkToDesk: (charId: string) => void;
  onChangeDesk: (charId: string, deskId: string | null) => void;
  onOpenOutput: (taskId: string) => void;
}

export const CharacterInspector: React.FC<CharacterInspectorProps> = ({
  character,
  desks,
  allCharacters,
  tasks,
  lang,
  onClose,
  onAssignTask,
  onEdit,
  onDelete,
  onSendCoffee,
  onWalkToDesk,
  onChangeDesk,
  onOpenOutput,
}) => {
  const charTasks = tasks
    .filter((tk) => tk.assigneeId === character.id)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 4);

  const statusMap: Record<Character['state'], { label: string; color: string }> = {
    idle: { label: t(lang, 'statusIdle'), color: 'bg-slate-700 text-slate-200' },
    walking: { label: t(lang, 'statusWalking'), color: 'bg-sky-500/20 text-sky-300' },
    sitting: { label: t(lang, 'statusSitting'), color: 'bg-indigo-500/25 text-indigo-200' },
    working: { label: t(lang, 'statusWorking'), color: 'bg-emerald-500/20 text-emerald-300 animate-pulse' },
    meeting: { label: t(lang, 'statusMeeting'), color: 'bg-purple-500/20 text-purple-300' },
    coffee: { label: t(lang, 'statusCoffee'), color: 'bg-amber-500/20 text-amber-300' },
    celebrating: { label: t(lang, 'statusCelebrating'), color: 'bg-yellow-500/20 text-yellow-200' },
    handoff: { label: t(lang, 'statusHandoff'), color: 'bg-cyan-500/20 text-cyan-300' },
  };

  const st = statusMap[character.state];
  const xpProgress = character.xp % 100;

  return (
    <aside className="absolute top-3 end-3 bottom-16 w-[325px] max-w-[92vw] bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl shadow-2xl z-20 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-3.5 border-b border-slate-800 bg-gradient-to-br from-slate-800/70 to-slate-900 flex items-start gap-3">
        <div className="relative w-18 h-18 rounded-2xl bg-slate-950/90 border border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
          <CharacterPreview3D
            appearance={character.appearance}
            isFounder={character.isFounder}
            size={72}
            interactive={false}
          />
          {character.isFounder && (
            <span className="absolute top-1 end-1 text-amber-400">
              <Crown className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <h2 className="text-base font-extrabold text-white truncate">{character.name}</h2>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-sky-400 font-semibold truncate">{character.title}</p>
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${st.color}`}>{st.label}</span>
            {character.isFounder && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {t(lang, 'founderBadge')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* Direct Control Hint */}
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-200 flex items-center gap-2">
          <Gamepad2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {lang === 'ar'
              ? 'اضغط أي مكان في الأرضية أو أي مكتب ليمشي له، أو حرّكه مباشرة بـ WASD / الأسهم!'
              : 'Click any floor or desk to walk there, or move directly with WASD / Arrow keys!'}
          </span>
        </div>

        {/* Stats Bars */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-2 text-center">
            <div className="text-[10px] text-slate-400">{t(lang, 'level')}</div>
            <div className="text-sm font-extrabold text-amber-400">Lv.{character.level}</div>
          </div>
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-2 text-center">
            <div className="text-[10px] text-slate-400">{t(lang, 'completedCount')}</div>
            <div className="text-sm font-extrabold text-emerald-400">{character.tasksCompleted}</div>
          </div>
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-2 text-center">
            <div className="text-[10px] text-slate-400">{t(lang, 'energy')}</div>
            <div className="text-sm font-extrabold text-sky-400">{Math.round(character.energy)}%</div>
          </div>
        </div>

        {/* XP Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>XP</span>
            <span>{xpProgress} / 100</span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-400 to-purple-500 transition-all duration-500"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
        </div>

        {/* Primary Action */}
        <button
          onClick={() => onAssignTask(character.id)}
          className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition cursor-pointer"
        >
          <Zap className="w-4 h-4" />
          {t(lang, 'giveTask')}
        </button>

        {/* Secondary Actions */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => onEdit(character)}
            className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex flex-col items-center justify-center gap-1 border border-slate-700 transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-sky-400" />
            <span>{lang === 'ar' ? 'تعديل' : 'Edit'}</span>
          </button>
          <button
            onClick={() => onWalkToDesk(character.id)}
            className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex flex-col items-center justify-center gap-1 border border-slate-700 transition cursor-pointer"
          >
            <Laptop className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t(lang, 'walkToDesk')}</span>
          </button>
          <button
            onClick={() => onSendCoffee(character.id)}
            className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex flex-col items-center justify-center gap-1 border border-slate-700 transition cursor-pointer"
          >
            <Coffee className="w-3.5 h-3.5 text-amber-400" />
            <span>{lang === 'ar' ? 'قهوة' : 'Coffee'}</span>
          </button>
        </div>

        {/* Desk Assignment */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <Laptop className="w-3.5 h-3.5 text-emerald-400" />
            {t(lang, 'assignedDesk')}
          </label>
          <select
            value={character.deskId ?? ''}
            onChange={(e) => onChangeDesk(character.id, e.target.value || null)}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
          >
            <option value="">{t(lang, 'noDesk')}</option>
            {desks.map((d, idx) => {
              const owner = allCharacters.find((c) => c.deskId === d.id && c.id !== character.id);
              const label = `${d.type === 'exec_desk' ? '👑' : '💻'} ${d.label || `Desk #${idx + 1}`}${
                owner ? ` (${owner.name})` : ''
              }`;
              return (
                <option key={d.id} value={d.id}>
                  {label}
                </option>
              );
            })}
          </select>
        </div>

        {/* Recent Work */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            {t(lang, 'recentWork')}
          </div>
          {charTasks.length === 0 ? (
            <div className="text-xs text-slate-500 bg-slate-950/50 border border-slate-800/80 rounded-xl p-3 text-center">
              {t(lang, 'noRecentWork')}
            </div>
          ) : (
            <div className="space-y-1.5">
              {charTasks.map((tk) => (
                <button
                  key={tk.id}
                  onClick={() => onOpenOutput(tk.id)}
                  className="w-full text-start p-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-slate-800 transition cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-200 truncate">{tk.title}</div>
                    <div className="text-[10px] text-slate-400 truncate">{tk.prompt}</div>
                  </div>
                  {tk.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : tk.status === 'running' ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-ping shrink-0" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer: Delete */}
      <div className="p-2.5 border-t border-slate-800 bg-slate-950/60">
        <button
          onClick={() => onDelete(character.id)}
          className="w-full py-1.5 rounded-xl text-rose-400 hover:bg-rose-500/15 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t(lang, 'deleteCharacter')}
        </button>
      </div>
    </aside>
  );
};
