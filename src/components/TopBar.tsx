import React from 'react';
import {
  Briefcase,
  Building2,
  Coins,
  FileText,
  Globe,
  Hammer,
  KeyRound,
  LogOut,
  MousePointer2,
  PaintBucket,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { Language, OfficeState, ToolMode } from '../types/game';
import { t } from '../i18n/translations';

interface TopBarProps {
  state: OfficeState;
  toolMode: ToolMode;
  currentUserName: string;
  isCompanyOwner: boolean;
  memberCount: number;
  onChangeMode: (mode: ToolMode) => void;
  onOpenGroups: () => void;
  onOpenNewCharacter: () => void;
  onOpenNewTask: () => void;
  onOpenMeeting: () => void;
  onOpenOutputs: () => void;
  onOpenSettings: () => void;
  onToggleLanguage: () => void;
  onToggleSound: () => void;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  toolMode,
  currentUserName,
  isCompanyOwner,
  memberCount,
  onChangeMode,
  onOpenGroups,
  onOpenNewCharacter,
  onOpenNewTask,
  onOpenMeeting,
  onOpenOutputs,
  onOpenSettings,
  onToggleLanguage,
  onToggleSound,
  onLogout,
}) => {
  const lang: Language = state.language;
  const activeCount = state.tasks.filter((tk) => tk.status === 'running' || tk.status === 'queued').length;
  const doneCount = state.tasks.filter((tk) => tk.status === 'completed').length;
  const isLiveAI = !state.settings.demoMode && Boolean(state.settings.apiKey.trim());

  const modes: { id: ToolMode; label: string; icon: React.ReactNode; activeClass: string }[] = [
    {
      id: 'select',
      label: t(lang, 'modeSelect'),
      icon: <MousePointer2 className="w-4 h-4" />,
      activeClass: 'bg-sky-500 text-slate-950 font-bold shadow-md shadow-sky-500/25',
    },
    {
      id: 'build',
      label: t(lang, 'modeBuild'),
      icon: <Hammer className="w-4 h-4" />,
      activeClass: 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/25',
    },
    {
      id: 'floor',
      label: t(lang, 'modeFloor'),
      icon: <PaintBucket className="w-4 h-4" />,
      activeClass: 'bg-violet-500 text-white font-bold shadow-md shadow-violet-500/25',
    },
    {
      id: 'delete',
      label: t(lang, 'modeDelete'),
      icon: <Trash2 className="w-4 h-4" />,
      activeClass: 'bg-rose-500 text-white font-bold shadow-md shadow-rose-500/25',
    },
  ];

  return (
    <header className="w-full bg-slate-950/95 backdrop-blur-xl border-b border-slate-800/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-30 shadow-xl">
      {/* Left: Brand & Quick Stats */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSettings}
          className="flex items-center gap-2.5 group cursor-pointer text-start"
          title={state.companyMotto}
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-sky-500/20 group-hover:scale-105 transition">
            <Briefcase className="w-5 h-5 text-white" />
          </div>
          <div className="leading-tight">
            <h1 className="text-sm md:text-base font-extrabold text-white tracking-tight flex items-center gap-1.5">
              {state.companyName}
            </h1>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3 text-sky-400" />
                {state.characters.length} {t(lang, 'employees')}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-amber-400 font-semibold">
                <Coins className="w-3 h-3" />
                {state.coins}
              </span>
              {activeCount > 0 && (
                <>
                  <span>•</span>
                  <span className="text-emerald-400 font-semibold animate-pulse">
                    ⚡ {activeCount} {t(lang, 'activeTasks')}
                  </span>
                </>
              )}
            </div>
          </div>
        </button>
      </div>

      {/* Center: Tool Modes */}
      <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl">
        {modes.map((m) => (
          <button
            key={m.id}
            onClick={() => onChangeMode(m.id)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
              toolMode === m.id ? m.activeClass : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {m.icon}
            <span className="hidden sm:inline">{m.label}</span>
          </button>
        ))}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          onClick={onOpenGroups}
          title={`${currentUserName} (${isCompanyOwner ? 'Owner' : 'Employee'})`}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/50 text-emerald-200 text-xs font-bold transition cursor-pointer"
        >
          <Building2 className="w-4 h-4 text-emerald-400" />
          <span className="hidden md:inline">
            {lang === 'ar' ? 'الشركات والجروب' : 'Groups'}
          </span>
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/30 text-[10px] font-extrabold">
            {isCompanyOwner ? '👑' : '💼'} {memberCount}
          </span>
        </button>

        <button
          onClick={onOpenNewCharacter}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-md shadow-indigo-600/25 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span className="hidden md:inline">{t(lang, 'addCharacter')}</span>
        </button>

        <button
          onClick={onOpenNewTask}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 text-xs font-extrabold transition shadow-md shadow-sky-500/25 cursor-pointer"
        >
          <Zap className="w-4 h-4" />
          <span className="hidden md:inline">{t(lang, 'assignTask')}</span>
        </button>

        <button
          onClick={onOpenMeeting}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-purple-600/90 hover:bg-purple-500 text-white text-xs font-bold transition shadow-md shadow-purple-600/25 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span className="hidden lg:inline">{t(lang, 'teamMeeting')}</span>
        </button>

        <button
          onClick={onOpenOutputs}
          className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold transition cursor-pointer"
        >
          <FileText className="w-4 h-4 text-sky-400" />
          <span className="hidden lg:inline">{t(lang, 'outputs')}</span>
          {(activeCount > 0 || doneCount > 0) && (
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                activeCount > 0 ? 'bg-emerald-500 text-slate-950 animate-pulse' : 'bg-sky-500/20 text-sky-300'
              }`}
            >
              {activeCount > 0 ? activeCount : doneCount}
            </span>
          )}
        </button>

        <button
          onClick={onOpenSettings}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
            isLiveAI
              ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/25'
              : 'bg-amber-500/15 border-amber-500/50 text-amber-300 hover:bg-amber-500/25 animate-pulse-glow'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span className="hidden sm:inline">{isLiveAI ? t(lang, 'liveAiBadge') : t(lang, 'apiSettings')}</span>
        </button>

        <button
          onClick={onToggleLanguage}
          title="AR / EN"
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700/70 text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1 text-xs font-bold"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
        </button>

        <button
          onClick={onToggleSound}
          title={state.soundEnabled ? t(lang, 'soundOn') : t(lang, 'soundOff')}
          className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700/70 text-slate-300 hover:text-white transition cursor-pointer"
        >
          {state.soundEnabled ? <Volume2 className="w-4 h-4 text-sky-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
        </button>

        <button
          onClick={onLogout}
          title={lang === 'ar' ? `تسجيل خروج (${currentUserName})` : `Sign Out (${currentUserName})`}
          className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 hover:text-white transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
