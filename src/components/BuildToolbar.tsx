import React from 'react';
import type { FloorType, FurnitureType, Language, ToolMode } from '../types/game';
import { FLOOR_CATALOG, FURNITURE_CATALOG } from '../data/presets';

interface BuildToolbarProps {
  lang: Language;
  toolMode: ToolMode;
  selectedFurniture: FurnitureType;
  selectedFloor: FloorType;
  onSelectFurniture: (f: FurnitureType) => void;
  onSelectFloor: (f: FloorType) => void;
}

export const BuildToolbar: React.FC<BuildToolbarProps> = ({
  lang,
  toolMode,
  selectedFurniture,
  selectedFloor,
  onSelectFurniture,
  onSelectFloor,
}) => {
  if (toolMode !== 'build' && toolMode !== 'floor') return null;

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[94vw]">
      <div className="bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 rounded-2xl p-2 shadow-2xl flex items-center gap-1.5 overflow-x-auto">
        {toolMode === 'build'
          ? FURNITURE_CATALOG.map((item) => {
              const active = selectedFurniture === item.type;
              return (
                <button
                  key={item.type}
                  onClick={() => onSelectFurniture(item.type)}
                  title={lang === 'ar' ? item.descAr : item.descEn}
                  className={`flex flex-col items-center justify-center min-w-[76px] px-2.5 py-2 rounded-xl border transition cursor-pointer shrink-0 ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-lg shadow-emerald-500/15'
                      : 'bg-slate-800/70 border-slate-700/60 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="text-xl leading-none mb-1">{item.emoji}</span>
                  <span className="text-[11px] font-bold whitespace-nowrap">
                    {lang === 'ar' ? item.nameAr : item.nameEn}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {item.w}×{item.h}
                  </span>
                </button>
              );
            })
          : FLOOR_CATALOG.map((fl) => {
              const active = selectedFloor === fl.type;
              return (
                <button
                  key={fl.type}
                  onClick={() => onSelectFloor(fl.type)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition cursor-pointer shrink-0 ${
                    active
                      ? 'bg-violet-500/25 border-violet-400 text-white shadow-lg'
                      : 'bg-slate-800/70 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-md border border-white/30 shadow-inner"
                    style={{ backgroundColor: fl.swatch }}
                  />
                  <span className="text-xs font-bold whitespace-nowrap">
                    {lang === 'ar' ? fl.nameAr : fl.nameEn}
                  </span>
                </button>
              );
            })}
      </div>
    </div>
  );
};
