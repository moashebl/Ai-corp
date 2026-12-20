import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  Copy,
  Crown,
  LogOut,
  MessageSquare,
  Plus,
  Send,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { CompanyRecord, PlatformDatabase, UserAccount } from '../types/auth';
import type { Language } from '../types/game';

interface GroupHubModalProps {
  lang: Language;
  db: PlatformDatabase;
  currentUser: UserAccount;
  activeCompany: CompanyRecord;
  onClose: () => void;
  onSwitchCompany: (companyId: string) => void;
  onCreateCompany: (name: string, motto: string, isPublic: boolean) => void;
  onJoinCompany: (codeOrId: string, jobTitle: string) => string | null;
  onHireUser: (companyId: string, emailOrId: string, jobTitle: string) => string | null;
  onRemoveMember: (companyId: string, userId: string) => void;
  onSendChat: (companyId: string, text: string) => void;
}

export const GroupHubModal: React.FC<GroupHubModalProps> = ({
  lang,
  db,
  currentUser,
  activeCompany,
  onClose,
  onSwitchCompany,
  onCreateCompany,
  onJoinCompany,
  onHireUser,
  onRemoveMember,
  onSendChat,
}) => {
  const [tab, setTab] = useState<'my_companies' | 'join' | 'hire' | 'chat'>('my_companies');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Create company form
  const [newCompName, setNewCompName] = useState('');
  const [newCompMotto, setNewCompMotto] = useState('');
  const [newCompPublic, setNewCompPublic] = useState(true);

  // Join form
  const [inviteCode, setInviteCode] = useState('');
  const [joinTitle, setJoinTitle] = useState(currentUser.defaultTitle);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Hire form
  const [hireEmail, setHireEmail] = useState('');
  const [hireTitle, setHireTitle] = useState(lang === 'ar' ? 'مبرمج ومطور' : 'Software Developer');

  // Group chat
  const [chatText, setChatText] = useState('');

  const myCompanies = db.companies.filter((c) =>
    c.members.some((m) => m.userId === currentUser.id)
  );
  const openCompanies = db.companies.filter(
    (c) => c.isPublic && !c.members.some((m) => m.userId === currentUser.id)
  );
  const isOwnerOfActive = activeCompany.ownerId === currentUser.id;
  const availableTalent = db.users.filter(
    (u) => !activeCompany.members.some((m) => m.userId === u.id)
  );

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompName.trim()) return;
    onCreateCompany(
      newCompName.trim(),
      newCompMotto.trim() || (lang === 'ar' ? 'شركة افتراضية 3D' : '3D Virtual Company'),
      newCompPublic
    );
    setNewCompName('');
    setNewCompMotto('');
    setFeedback({
      ok: true,
      msg: lang === 'ar' ? '✅ تم إنشاء الشركة الجديدة ودخولها!' : '✅ Created and entered your new company!',
    });
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    const err = onJoinCompany(inviteCode.trim(), joinTitle.trim());
    if (err) {
      setFeedback({ ok: false, msg: err });
    } else {
      setInviteCode('');
      setFeedback({
        ok: true,
        msg:
          lang === 'ar'
            ? '🎉 تم الانضمام للشركة كموظف ونزل أفاتارك الـ 3D في مكتبهم!'
            : '🎉 Joined the company as an employee! Your 3D avatar is now in their office!',
      });
    }
  };

  const handleHireSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hireEmail.trim()) return;
    const err = onHireUser(activeCompany.id, hireEmail.trim(), hireTitle.trim());
    if (err) {
      setFeedback({ ok: false, msg: err });
    } else {
      setHireEmail('');
      setFeedback({
        ok: true,
        msg:
          lang === 'ar'
            ? '🤝 تم توظيف العضو بنجاح ونزلت شخصيته الـ 3D في مكتبك!'
            : '🤝 Hired successfully! Their 3D character joined your office!',
      });
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(activeCompany.id, chatText);
    setChatText('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-4xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-purple-600 flex items-center justify-center text-white shadow-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                {lang === 'ar' ? 'الشركات والجروبات والتوظيف' : 'Companies, Groups & Hiring Hub'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {lang === 'ar'
                  ? `مسجّل كـ ${currentUser.name} (${currentUser.email}) • الشركة الحالية: ${activeCompany.name}`
                  : `Signed in as ${currentUser.name} (${currentUser.email}) • Active: ${activeCompany.name}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-950 p-1 rounded-2xl border border-slate-800">
            <button
              onClick={() => {
                setTab('my_companies');
                setFeedback(null);
              }}
              className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'my_companies' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Building2 className="w-4 h-4" />
              {lang === 'ar' ? `شركاتي (${myCompanies.length})` : `My Companies (${myCompanies.length})`}
            </button>
            <button
              onClick={() => {
                setTab('join');
                setFeedback(null);
              }}
              className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'join' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              {lang === 'ar' ? 'انضم كموظف' : 'Join as Employee'}
            </button>
            <button
              onClick={() => {
                setTab('hire');
                setFeedback(null);
              }}
              className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'hire' ? 'bg-purple-500 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              {lang === 'ar' ? 'توظيف وفريقك' : 'Hire & Team'}
            </button>
            <button
              onClick={() => {
                setTab('chat');
                setFeedback(null);
              }}
              className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'chat' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              {lang === 'ar' ? 'شات الجروب' : 'Group Chat'}
            </button>
          </div>
        </div>

        {/* Feedback Toast */}
        {feedback && (
          <div className="px-5 pt-3">
            <div
              className={`p-3 rounded-xl text-xs font-bold border ${
                feedback.ok
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
              }`}
            >
              {feedback.msg}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'my_companies' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myCompanies.map((comp) => {
                  const isActive = comp.id === activeCompany.id;
                  const myMember = comp.members.find((m) => m.userId === currentUser.id);
                  const isOwner = comp.ownerId === currentUser.id;
                  return (
                    <div
                      key={comp.id}
                      className={`p-4 rounded-2xl border space-y-3 transition ${
                        isActive
                          ? 'bg-sky-500/10 border-sky-400 shadow-lg shadow-sky-500/10'
                          : 'bg-slate-950/70 border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-sm font-extrabold text-white">{comp.name}</h3>
                            {isOwner ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                                <Crown className="w-3 h-3" />
                                {lang === 'ar' ? 'مالك الشركة' : 'Owner'}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                💼 {lang === 'ar' ? `موظف (${myMember?.jobTitle})` : `Employee (${myMember?.jobTitle})`}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{comp.motto}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-3 py-2">
                        <div className="text-[11px] text-slate-400">
                          {lang === 'ar' ? 'كود الدعوة:' : 'Invite Code:'}{' '}
                          <span className="font-mono-code font-bold text-sky-300">{comp.inviteCode}</span>
                        </div>
                        <button
                          onClick={() => handleCopy(comp.inviteCode)}
                          className="text-xs font-bold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCode === comp.inviteCode ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              {lang === 'ar' ? 'تم النسخ' : 'Copied'}
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-sky-400" />
                              {lang === 'ar' ? 'نسخ' : 'Copy'}
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400">
                          👥 {comp.members.length} {lang === 'ar' ? 'أعضاء حقيقيين' : 'real members'} • 🤖{' '}
                          {comp.officeState.characters.length} {lang === 'ar' ? 'شخصية 3D' : '3D avatars'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {!isOwner && (
                            <button
                              onClick={() => onRemoveMember(comp.id, currentUser.id)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <LogOut className="w-3 h-3" />
                              {lang === 'ar' ? 'مغادرة' : 'Leave'}
                            </button>
                          )}
                          <button
                            onClick={() => {
                              onSwitchCompany(comp.id);
                              onClose();
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                              isActive
                                ? 'bg-sky-500 text-slate-950'
                                : 'bg-slate-800 hover:bg-slate-700 text-white'
                            }`}
                          >
                            {isActive
                              ? lang === 'ar'
                                ? 'أنت هنا الآن ✓'
                                : 'Active ✓'
                              : lang === 'ar'
                                ? 'دخول المكتب 3D'
                                : 'Enter 3D Office'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Create New Company */}
              <form
                onSubmit={handleCreateSubmit}
                className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3"
              >
                <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-sky-400" />
                  {lang === 'ar' ? 'إنشاء شركة / جروب جديد' : 'Create a New Company / Group'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newCompName}
                    onChange={(e) => setNewCompName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم الشركة الجديدة...' : 'New company name...'}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    value={newCompMotto}
                    onChange={(e) => setNewCompMotto(e.target.value)}
                    placeholder={lang === 'ar' ? 'وصف مختصر للشركة...' : 'Company motto...'}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCompPublic}
                      onChange={(e) => setNewCompPublic(e.target.checked)}
                      className="accent-sky-400"
                    />
                    {lang === 'ar'
                      ? 'شركة عامة (تظهر في قائمة الشركات المفتوحة للانضمام)'
                      : 'Public company (discoverable by other users)'}
                  </label>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    {lang === 'ar' ? '+ إنشاء الشركة' : '+ Create Company'}
                  </button>
                </div>
              </form>
            </>
          )}

          {tab === 'join' && (
            <div className="space-y-5">
              {/* Join via Invite Code */}
              <form
                onSubmit={handleJoinSubmit}
                className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3"
              >
                <div className="text-xs font-extrabold text-emerald-300">
                  {lang === 'ar'
                    ? 'انضم لشركة صديقك بكود الدعوة وابقى موظف عنده!'
                    : "Join a friend's company with an Invite Code and work there as an employee!"}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="e.g. AHM-2026"
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono-code text-white uppercase focus:outline-none focus:border-emerald-400"
                  />
                  <input
                    type="text"
                    value={joinTitle}
                    onChange={(e) => setJoinTitle(e.target.value)}
                    placeholder={lang === 'ar' ? 'وظيفتك هناك (مثلاً: مبرمج)' : 'Your Job Title'}
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    className="py-2 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    {lang === 'ar' ? 'انضم كموظف الآن 🚀' : 'Join as Employee 🚀'}
                  </button>
                </div>
              </form>

              {/* Public Discoverable Companies */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold text-slate-300">
                  {lang === 'ar' ? 'شركات مفتوحة تقدر تنضم ليها كموظف:' : 'Open Companies You Can Join:'}
                </div>
                {openCompanies.length === 0 ? (
                  <div className="text-xs text-slate-500 p-4 text-center border border-dashed border-slate-800 rounded-2xl">
                    {lang === 'ar'
                      ? 'أنت بالفعل منضم لكل الشركات المتاحة حالياً!'
                      : 'You are already a member of all currently open companies!'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {openCompanies.map((comp) => (
                      <div
                        key={comp.id}
                        className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-extrabold text-white">{comp.name}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{comp.motto}</div>
                          <div className="text-[11px] text-sky-400 mt-1.5">
                            👑 {lang === 'ar' ? 'المؤسس:' : 'Founder:'} {comp.ownerName} •{' '}
                            <span className="font-mono-code text-slate-400">{comp.inviteCode}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            const err = onJoinCompany(comp.id, joinTitle.trim());
                            if (err) setFeedback({ ok: false, msg: err });
                            else {
                              setFeedback({
                                ok: true,
                                msg:
                                  lang === 'ar'
                                    ? `✅ انضممت لشركة "${comp.name}" كموظف!`
                                    : `✅ Joined "${comp.name}" as an employee!`,
                              });
                            }
                          }}
                          className="w-full py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-extrabold transition cursor-pointer"
                        >
                          {lang === 'ar' ? '💼 انضم كموظف في هذه الشركة' : '💼 Join as Employee'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'hire' && (
            <div className="space-y-5">
              {/* Current Company Members */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold text-slate-300 flex items-center justify-between">
                  <span>
                    {lang === 'ar'
                      ? `أعضاء شركة "${activeCompany.name}" (${activeCompany.members.length})`
                      : `Members of "${activeCompany.name}" (${activeCompany.members.length})`}
                  </span>
                  <span className="font-mono-code text-sky-400 text-[11px]">
                    Code: {activeCompany.inviteCode}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeCompany.members.map((m) => (
                    <div
                      key={m.userId}
                      className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                          {m.roleInCompany === 'owner' ? '👑' : '💼'} {m.userName}
                        </div>
                        <div className="text-[11px] text-sky-400 truncate">{m.jobTitle}</div>
                        <div className="text-[10px] text-slate-500 font-mono-code truncate">{m.userEmail}</div>
                      </div>
                      {isOwnerOfActive && m.roleInCompany !== 'owner' && (
                        <button
                          onClick={() => onRemoveMember(activeCompany.id, m.userId)}
                          className="px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-[10px] font-bold cursor-pointer"
                        >
                          {lang === 'ar' ? 'إزالة' : 'Remove'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Hire by Email (Owner Only) */}
              {isOwnerOfActive ? (
                <>
                  <form
                    onSubmit={handleHireSubmit}
                    className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/30 space-y-3"
                  >
                    <div className="text-xs font-extrabold text-purple-200 flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4 text-purple-400" />
                      {lang === 'ar'
                        ? 'وظّف أي مستخدم مسجّل في شركتك بإيميله'
                        : 'Hire Any Registered User into Your Company by Email'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="email"
                        dir="ltr"
                        required
                        value={hireEmail}
                        onChange={(e) => setHireEmail(e.target.value)}
                        placeholder="friend@example.com"
                        className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-400"
                      />
                      <input
                        type="text"
                        value={hireTitle}
                        onChange={(e) => setHireTitle(e.target.value)}
                        placeholder={lang === 'ar' ? 'الوظيفة في شركتك' : 'Role in your company'}
                        className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-400"
                      />
                      <button
                        type="submit"
                        className="py-2 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-extrabold cursor-pointer"
                      >
                        {lang === 'ar' ? 'توظيف في شركتي 🤝' : 'Hire Now 🤝'}
                      </button>
                    </div>
                  </form>

                  {/* Available Registered Users Directory */}
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-slate-300">
                      {lang === 'ar'
                        ? 'مستخدمون مسجلون يمكنك توظيفهم بضغطة زر:'
                        : 'Registered Talent Available to Hire:'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {availableTalent.map((u) => (
                        <div
                          key={u.id}
                          className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">{u.name}</div>
                            <div className="text-[11px] text-sky-400 truncate">{u.defaultTitle}</div>
                            <div className="text-[10px] text-slate-500 font-mono-code truncate">{u.email}</div>
                          </div>
                          <button
                            onClick={() => {
                              const err = onHireUser(activeCompany.id, u.id, u.defaultTitle);
                              if (err) setFeedback({ ok: false, msg: err });
                              else
                                setFeedback({
                                  ok: true,
                                  msg:
                                    lang === 'ar'
                                      ? `🤝 تم توظيف ${u.name} في شركتك ونزل مكتبه الـ 3D!`
                                      : `🤝 Hired ${u.name} into your 3D office!`,
                                });
                            }}
                            className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/35 border border-purple-500/40 text-purple-200 text-xs font-extrabold shrink-0 flex items-center gap-1 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            {lang === 'ar' ? 'توظيف' : 'Hire'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 text-center">
                  {lang === 'ar'
                    ? 'أنت تعمل حالياً كموظف في هذه الشركة. لتوظيف ناس في شركتك، انتقل إلى شركتك من تبويب "شركاتي".'
                    : 'You are currently an employee here. Switch to a company you own in "My Companies" to hire users.'}
                </div>
              )}
            </div>
          )}

          {tab === 'chat' && (
            <div className="flex flex-col h-[420px] bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {activeCompany.chat.map((msg) => {
                  const isMe = msg.userId === currentUser.id;
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <div className="text-[10px] text-slate-400 mb-0.5 px-1">
                        {msg.roleInCompany === 'owner' ? '👑 ' : '💼 '}
                        {msg.userName}
                      </div>
                      <div
                        className={`max-w-[82%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                          isMe
                            ? 'bg-sky-500 text-slate-950 font-bold'
                            : 'bg-slate-800 text-slate-100 border border-slate-700'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSendChat} className="p-3 border-t border-slate-800 flex gap-2 bg-slate-900/90">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={lang === 'ar' ? 'اكتب رسالة لأعضاء الجروب...' : 'Message your company group...'}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {lang === 'ar' ? 'إرسال' : 'Send'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
