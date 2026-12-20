import React, { useEffect, useRef, useState } from 'react';
import { Crown, Dice5, Palette, Save, Upload, User, X } from 'lucide-react';
import type {
  Character,
  CharacterAppearance,
  CharacterRoleId,
  FurnitureItem,
  Language,
} from '../types/game';
import {
  ACCESSORIES,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  ROLE_PRESETS,
  SKIN_TONES,
} from '../data/presets';
import { drawCharacterSprite } from '../engine/renderer';
import { t } from '../i18n/translations';

interface CharacterCreatorModalProps {
  lang: Language;
  initialCharacter?: Character | null;
  desks: FurnitureItem[];
  allCharacters: Character[];
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    title: string;
    roleId: CharacterRoleId;
    systemPrompt: string;
    isFounder: boolean;
    deskId: string | null;
    appearance: CharacterAppearance;
  }) => void;
}

function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({
  lang,
  initialCharacter,
  desks,
  allCharacters,
  onClose,
  onSave,
}) => {
  const defaultRole = ROLE_PRESETS[1]; // Developer
  const freeDesk = desks.find((d) => !allCharacters.some((c) => c.deskId === d.id)) ?? null;

  const [tab, setTab] = useState<'identity' | 'appearance'>('identity');
  const [name, setName] = useState(initialCharacter?.name ?? '');
  const [roleId, setRoleId] = useState<CharacterRoleId>(initialCharacter?.roleId ?? defaultRole.id);
  const [title, setTitle] = useState(
    initialCharacter?.title ?? (lang === 'ar' ? defaultRole.nameAr : defaultRole.nameEn)
  );
  const [systemPrompt, setSystemPrompt] = useState(
    initialCharacter?.systemPrompt ?? (lang === 'ar' ? defaultRole.systemPromptAr : defaultRole.systemPromptEn)
  );
  const [isFounder, setIsFounder] = useState(initialCharacter?.isFounder ?? false);
  const [deskId, setDeskId] = useState<string | null>(
    initialCharacter ? initialCharacter.deskId : freeDesk?.id ?? null
  );
  const [appearance, setAppearance] = useState<CharacterAppearance>(
    initialCharacter?.appearance ?? {
      skinColor: SKIN_TONES[2],
      hairStyle: 'short',
      hairColor: HAIR_COLORS[0],
      outfitStyle: defaultRole.defaultOutfitStyle,
      outfitColor: defaultRole.defaultOutfitColor,
      accentColor: defaultRole.badgeColor,
      accessory: 'none',
    }
  );

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live animated preview
  useEffect(() => {
    let raf = 0;
    const draw = (time: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const bob = Math.sin(time * 0.005) * 3;
          drawCharacterSprite(ctx, canvas.width / 2, canvas.height / 2 + 16, appearance, {
            scale: 2.55,
            bob,
            isFounder,
            time,
          });
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [appearance, isFounder]);

  const handleRoleChange = (newRoleId: CharacterRoleId) => {
    setRoleId(newRoleId);
    const preset = ROLE_PRESETS.find((r) => r.id === newRoleId);
    if (preset) {
      setTitle(lang === 'ar' ? preset.nameAr : preset.nameEn);
      setSystemPrompt(lang === 'ar' ? preset.systemPromptAr : preset.systemPromptEn);
      setAppearance((prev) => ({
        ...prev,
        outfitStyle: preset.defaultOutfitStyle,
        outfitColor: preset.defaultOutfitColor,
        accentColor: preset.badgeColor,
      }));
    }
  };

  const handleRandomize = () => {
    setAppearance((prev) => ({
      ...prev,
      skinColor: randomPick(SKIN_TONES),
      hairStyle: randomPick(HAIR_STYLES).id,
      hairColor: randomPick(HAIR_COLORS),
      outfitStyle: randomPick(OUTFIT_STYLES).id,
      outfitColor: randomPick(OUTFIT_COLORS),
      accentColor: randomPick(OUTFIT_COLORS),
      accessory: randomPick(ACCESSORIES).id,
    }));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Resize cleanly to 96x96 so localStorage stays tiny & fast
        const c = document.createElement('canvas');
        c.width = 96;
        c.height = 96;
        const cx = c.getContext('2d');
        if (!cx) return;
        const size = Math.min(img.width, img.height);
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;
        cx.drawImage(img, sx, sy, size, size, 0, 0, 96, 96);
        const dataUrl = c.toDataURL('image/jpeg', 0.82);
        setAppearance((prev) => ({ ...prev, photoDataUrl: dataUrl }));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = name.trim() || (lang === 'ar' ? 'موظف جديد' : 'New Employee');
    onSave({
      id: initialCharacter?.id,
      name: finalName,
      title: title.trim() || (lang === 'ar' ? 'عضو فريق' : 'Team Member'),
      roleId,
      systemPrompt: systemPrompt.trim(),
      isFounder,
      deskId,
      appearance,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-3xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <User className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-extrabold text-white">
              {initialCharacter ? t(lang, 'editCharTitle') : t(lang, 'createCharTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
          {/* Left Preview Studio */}
          <div className="md:col-span-4 bg-gradient-to-b from-slate-950 to-slate-900 border-b md:border-b-0 md:border-e border-slate-800 p-5 flex flex-col items-center justify-center gap-4">
            <div className="relative w-44 h-44 rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-inner flex items-center justify-center overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.16),transparent_70%)]" />
              <canvas ref={previewCanvasRef} width={176} height={176} className="w-44 h-44 relative z-10" />
            </div>

            <div className="text-center">
              <div className="text-base font-extrabold text-white flex items-center justify-center gap-1.5">
                {isFounder && <Crown className="w-4 h-4 text-amber-400" />}
                {name.trim() || (lang === 'ar' ? 'اسم الشخصية' : 'Character Name')}
              </div>
              <div className="text-xs text-sky-400 font-semibold mt-0.5">{title}</div>
            </div>

            <div className="flex flex-wrap justify-center gap-2 w-full">
              <button
                type="button"
                onClick={handleRandomize}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
              >
                <Dice5 className="w-4 h-4 text-purple-400" />
                {t(lang, 'randomize')}
              </button>

              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer">
                <Upload className="w-4 h-4 text-sky-400" />
                <span>{t(lang, 'uploadPhoto')}</span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>

              {appearance.photoDataUrl && (
                <button
                  type="button"
                  onClick={() => setAppearance((p) => ({ ...p, photoDataUrl: undefined }))}
                  className="text-xs text-rose-400 hover:underline cursor-pointer"
                >
                  {t(lang, 'removePhoto')}
                </button>
              )}
            </div>
          </div>

          {/* Right Form Controls */}
          <div className="md:col-span-8 p-5 flex flex-col gap-4">
            {/* Tabs */}
            <div className="flex gap-2 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setTab('identity')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  tab === 'identity' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <User className="w-4 h-4" />
                {t(lang, 'tabIdentity')}
              </button>
              <button
                type="button"
                onClick={() => setTab('appearance')}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  tab === 'appearance' ? 'bg-purple-500 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Palette className="w-4 h-4" />
                {t(lang, 'tabAppearance')}
              </button>
            </div>

            {tab === 'identity' ? (
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'charName')}</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t(lang, 'charNamePlaceholder')}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'jobTitle')}</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                {/* Founder Checkbox */}
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFounder}
                    onChange={(e) => setIsFounder(e.target.checked)}
                    className="w-4 h-4 accent-amber-400"
                  />
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-amber-200">{t(lang, 'isFounderLabel')}</span>
                </label>

                {/* Role Presets */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'rolePreset')}</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {ROLE_PRESETS.map((r) => (
                      <button
                        type="button"
                        key={r.id}
                        onClick={() => handleRoleChange(r.id)}
                        className={`px-2.5 py-2 rounded-xl border text-xs font-bold text-start transition cursor-pointer truncate ${
                          roleId === r.id
                            ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                            : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className="inline-block w-2 h-2 rounded-full me-1.5"
                          style={{ backgroundColor: r.badgeColor }}
                        />
                        {lang === 'ar' ? r.nameAr : r.nameEn}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Desk select */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'deskSelect')}</label>
                  <select
                    value={deskId ?? ''}
                    onChange={(e) => setDeskId(e.target.value || null)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="">{t(lang, 'noDesk')}</option>
                    {desks.map((d, idx) => {
                      const owner = allCharacters.find(
                        (c) => c.deskId === d.id && c.id !== initialCharacter?.id
                      );
                      return (
                        <option key={d.id} value={d.id}>
                          {d.type === 'exec_desk' ? '👑' : '💻'} {d.label || `Desk #${idx + 1}`}
                          {owner ? ` (${owner.name})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* System Prompt */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'systemPrompt')}</label>
                  <textarea
                    rows={3}
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Skin Tone */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'skinTone')}</label>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_TONES.map((col) => (
                      <button
                        type="button"
                        key={col}
                        onClick={() => setAppearance((p) => ({ ...p, skinColor: col }))}
                        className={`w-8 h-8 rounded-full border-2 transition cursor-pointer ${
                          appearance.skinColor === col ? 'border-sky-400 scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>

                {/* Hair Style */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'hairStyle')}</label>
                  <div className="flex flex-wrap gap-1.5">
                    {HAIR_STYLES.map((hs) => (
                      <button
                        type="button"
                        key={hs.id}
                        onClick={() => setAppearance((p) => ({ ...p, hairStyle: hs.id }))}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                          appearance.hairStyle === hs.id
                            ? 'bg-purple-500/25 border-purple-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {lang === 'ar' ? hs.nameAr : hs.nameEn}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hair Color */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'hairColor')}</label>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_COLORS.map((col) => (
                      <button
                        type="button"
                        key={col}
                        onClick={() => setAppearance((p) => ({ ...p, hairColor: col }))}
                        className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                          appearance.hairColor === col ? 'border-sky-400 scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>

                {/* Outfit Style */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'outfitStyle')}</label>
                  <div className="flex flex-wrap gap-1.5">
                    {OUTFIT_STYLES.map((os) => (
                      <button
                        type="button"
                        key={os.id}
                        onClick={() => setAppearance((p) => ({ ...p, outfitStyle: os.id }))}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                          appearance.outfitStyle === os.id
                            ? 'bg-sky-500/25 border-sky-400 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {lang === 'ar' ? os.nameAr : os.nameEn}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Outfit Color */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'outfitColor')}</label>
                  <div className="flex flex-wrap gap-2">
                    {OUTFIT_COLORS.map((col) => (
                      <button
                        type="button"
                        key={col}
                        onClick={() => setAppearance((p) => ({ ...p, outfitColor: col }))}
                        className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                          appearance.outfitColor === col ? 'border-white scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>

                {/* Accessories */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">{t(lang, 'accessory')}</label>
                  <div className="flex flex-wrap gap-1.5">
                    {ACCESSORIES.map((acc) => (
                      <button
                        type="button"
                        key={acc.id}
                        onClick={() => setAppearance((p) => ({ ...p, accessory: acc.id }))}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                          appearance.accessory === acc.id
                            ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {lang === 'ar' ? acc.nameAr : acc.nameEn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition cursor-pointer"
          >
            {t(lang, 'cancel')}
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-sky-500/20 transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {t(lang, 'saveChar')}
          </button>
        </div>
      </form>
    </div>
  );
};
