import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  Dice5,
  Globe,
  Lock,
  LogIn,
  Mail,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import type { CharacterAppearance, CharacterRoleId, Language } from '../types/game';
import type { UserAccount } from '../types/auth';
import {
  ACCESSORIES,
  BEARD_STYLES,
  EYE_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  PANTS_COLORS,
  ROLE_PRESETS,
  SKIN_TONES,
} from '../data/presets';
import { CharacterPreview3D } from './CharacterPreview3D';

interface AuthScreenProps {
  lang: Language;
  registeredUsers: UserAccount[];
  onToggleLanguage: () => void;
  onLogin: (email: string, password: string) => Promise<string | null>;
  onRegister: (payload: {
    name: string;
    email: string;
    password: string;
    defaultTitle: string;
    defaultRoleId: CharacterRoleId;
    avatar: CharacterAppearance;
    companyName?: string;
  }) => Promise<string | null>;
}

function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  lang,
  registeredUsers,
  onToggleLanguage,
  onLogin,
  onRegister,
}) => {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [roleId, setRoleId] = useState<CharacterRoleId>('ceo');
  const [jobTitle, setJobTitle] = useState(
    lang === 'ar' ? 'المؤسس والمدير التنفيذي' : 'Founder & CEO'
  );
  const [avatar, setAvatar] = useState<CharacterAppearance>({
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
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRandomize = () => {
    setAvatar({
      skinColor: randomPick(SKIN_TONES),
      hairStyle: randomPick(HAIR_STYLES).id,
      hairColor: randomPick(HAIR_COLORS),
      beardStyle: randomPick(BEARD_STYLES).id,
      eyeColor: randomPick(EYE_COLORS),
      outfitStyle: randomPick(OUTFIT_STYLES).id,
      outfitColor: randomPick(OUTFIT_COLORS),
      pantsColor: randomPick(PANTS_COLORS),
      accentColor: randomPick(OUTFIT_COLORS),
      accessory: randomPick(ACCESSORIES).id,
    });
  };

  const handleRoleSelect = (id: CharacterRoleId) => {
    setRoleId(id);
    const preset = ROLE_PRESETS.find((r) => r.id === id);
    if (preset) {
      setJobTitle(lang === 'ar' ? preset.nameAr : preset.nameEn);
      setAvatar((p) => ({
        ...p,
        outfitStyle: preset.defaultOutfitStyle,
        outfitColor: preset.defaultOutfitColor,
        accentColor: preset.badgeColor,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const err = await onLogin(email, password);
        if (err) setError(err);
      } else {
        const err = await onRegister({
          name,
          email,
          password,
          defaultTitle: jobTitle,
          defaultRoleId: roleId,
          avatar,
          companyName,
        });
        if (err) setError(err);
      }
    } finally {
      setLoading(false);
    }
  };

  const customUsers = registeredUsers.filter((u) => !u.id.startsWith('user-seed-'));

  return (
    <div className="h-screen w-full bg-[#060a14] text-slate-100 flex items-center justify-center p-4 relative overflow-y-auto">
      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -start-32 w-96 h-96 rounded-full bg-sky-500/15 blur-[110px]" />
        <div className="absolute -bottom-32 -end-32 w-96 h-96 rounded-full bg-purple-600/15 blur-[110px]" />
      </div>

      {/* Language Switcher */}
      <button
        onClick={onToggleLanguage}
        className="fixed top-4 end-4 z-20 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
      >
        <Globe className="w-3.5 h-3.5 text-sky-400" />
        {lang === 'ar' ? 'English' : 'العربية'}
      </button>

      <div className="relative z-10 w-full max-w-4xl bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left: 3D Avatar Preview & Pitch */}
        <div className="md:col-span-5 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border-b md:border-b-0 md:border-e border-slate-800 p-6 flex flex-col items-center justify-center text-center gap-3.5">
          <div className="flex items-center gap-2 text-sky-400 text-xs font-extrabold tracking-wide uppercase">
            <Sparkles className="w-4 h-4" />
            <span>3D Virtual AI Company</span>
          </div>

          <h1 className="text-2xl font-black text-white">
            {lang === 'ar' ? 'شركة محمد الذكية 3D' : "Mohamed's AI Corp 3D"}
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
            {lang === 'ar'
              ? 'اعمل حسابك، ابني شركتك الـ 3D، وظّف أصحابك أو انضم لشركاتهم كموظف، وشغّل فريقك بالـ Gemini API Key!'
              : 'Create your account, build your 3D HQ, hire friends or join their companies as an employee, and power your team with AI!'}
          </p>

          <div className="relative rounded-3xl bg-slate-950/90 border border-slate-800 p-2 shadow-inner">
            <CharacterPreview3D appearance={avatar} isFounder={roleId === 'ceo'} size={215} interactive />
          </div>

          {mode === 'signup' && (
            <button
              type="button"
              onClick={handleRandomize}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Dice5 className="w-4 h-4 text-purple-400" />
              {lang === 'ar' ? 'تغيير شكل شخصيتي 3D' : 'Randomize My 3D Look'}
            </button>
          )}
        </div>

        {/* Right: Login / Sign Up Form */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center gap-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'signup'
                  ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              {lang === 'ar' ? 'إنشاء حساب جديد' : 'Create Account'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-emerald-500 to-sky-500 text-slate-950 shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LogIn className="w-4 h-4" />
              {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {lang === 'ar' ? 'اسمك' : 'Your Name'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={lang === 'ar' ? 'مثلاً: محمد علاء' : 'e.g. Mohamed Alaa'}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl ps-9 pe-3 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {lang === 'ar' ? 'اسم شركتك (اختياري)' : 'Your Company Name (Optional)'}
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3" />
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder={lang === 'ar' ? 'شركة محمد الذكية' : "Mohamed's AI Corp"}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl ps-9 pe-3 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                {lang === 'ar' ? 'البريد الإلكتروني (Email)' : 'Email Address'}
              </label>
              <div className="relative" dir="ltr">
                <Mail className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 left-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                {lang === 'ar' ? 'كلمة المرور (Password)' : 'Password'}
              </label>
              <div className="relative" dir="ltr">
                <Lock className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 left-3" />
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-sky-400" />
                  {lang === 'ar' ? 'تخصصك / وظيفتك الأساسية' : 'Your Main Role / Specialty'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {ROLE_PRESETS.slice(0, 4).map((r) => (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => handleRoleSelect(r.id)}
                      className={`px-2 py-1.5 rounded-xl border text-[11px] font-bold truncate transition cursor-pointer ${
                        roleId === r.id
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {lang === 'ar' ? r.nameAr.split('(')[0].trim() : r.nameEn}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-200">
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-600 hover:from-sky-400 hover:to-purple-500 text-white font-extrabold text-sm shadow-xl shadow-sky-500/20 transition cursor-pointer"
            >
              {mode === 'signup'
                ? lang === 'ar'
                  ? 'ابدأ الآن وادخل شركتك الـ 3D 🚀'
                  : 'Create Account & Enter 3D Office 🚀'
                : lang === 'ar'
                  ? 'دخول إلى حسابي'
                  : 'Sign In to My Account'}
            </button>
          </form>

          {/* Helpful hint for previously registered local accounts */}
          {mode === 'login' && customUsers.length > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-[11px] text-slate-400 font-bold">
                {lang === 'ar' ? 'الحسابات المسجلة على هذا الجهاز:' : 'Registered accounts on this device:'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {customUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setEmail(u.email)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-sky-300 font-semibold cursor-pointer"
                  >
                    {u.name} ({u.email})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
