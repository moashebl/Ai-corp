import React, { useState } from 'react';
import { Loader2, MessageSquare, Sparkles, Users, X } from 'lucide-react';
import type { Character, Language, MeetingSession } from '../types/game';
import { t } from '../i18n/translations';

interface MeetingModalProps {
  lang: Language;
  characters: Character[];
  meetings: MeetingSession[];
  activeMeetingId: string | null;
  onClose: () => void;
  onStartMeeting: (topic: string, participantIds: string[]) => void;
}

export const MeetingModal: React.FC<MeetingModalProps> = ({
  lang,
  characters,
  meetings,
  activeMeetingId,
  onClose,
  onStartMeeting,
}) => {
  const [topic, setTopic] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(characters.slice(0, 4).map((c) => c.id));
  const [viewingId, setViewingId] = useState<string | null>(activeMeetingId || meetings[0]?.id || null);

  const toggleParticipant = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const currentMeeting =
    meetings.find((m) => m.id === (activeMeetingId || viewingId)) || meetings[0] || null;
  const isRunning = meetings.some((m) => m.status === 'running');

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || selectedIds.length === 0 || isRunning) return;
    onStartMeeting(topic.trim(), selectedIds);
    setTopic('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-3xl max-h-[90vh] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-base font-extrabold text-white">{t(lang, 'meetingTitle')}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* New Meeting Form */}
          <form onSubmit={handleStart} className="space-y-3 bg-slate-950/60 border border-slate-800 rounded-2xl p-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {t(lang, 'meetingTopicLabel')}
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={t(lang, 'meetingTopicPlaceholder')}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-purple-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {t(lang, 'selectParticipants')}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {characters.map((ch) => {
                  const chosen = selectedIds.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleParticipant(ch.id)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        chosen
                          ? 'bg-purple-500/25 border-purple-400 text-purple-100'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {chosen ? '✓ ' : ''}
                      {ch.name} <span className="opacity-65">({ch.title})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!topic.trim() || selectedIds.length === 0 || isRunning}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-40 text-white text-xs font-extrabold flex items-center gap-2 shadow-lg transition cursor-pointer"
              >
                {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {t(lang, 'startMeetingBtn')}
              </button>
            </div>
          </form>

          {/* Past meeting selector */}
          {meetings.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <span className="text-[11px] font-bold text-slate-400 shrink-0">{t(lang, 'pastMeetings')}:</span>
              {meetings.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setViewingId(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 cursor-pointer border ${
                    currentMeeting?.id === m.id
                      ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  {m.topic.slice(0, 26)}
                </button>
              ))}
            </div>
          )}

          {/* Live / Selected Meeting Transcript */}
          {currentMeeting && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-purple-400" />
                  {currentMeeting.topic}
                </h3>
                {currentMeeting.status === 'running' && (
                  <span className="text-xs text-purple-300 flex items-center gap-1.5 animate-pulse">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {t(lang, 'meetingInProgress')}
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                {currentMeeting.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-sky-400">
                        {msg.characterName}{' '}
                        <span className="text-slate-400 font-normal">• {msg.roleTitle}</span>
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </p>
                  </div>
                ))}
              </div>

              {currentMeeting.summary && (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-950/60 to-indigo-950/50 border border-purple-500/40 space-y-2">
                  <div className="text-xs font-extrabold text-purple-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    {t(lang, 'meetingSummaryTitle')}
                  </div>
                  <div className="text-xs sm:text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
                    {currentMeeting.summary}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
