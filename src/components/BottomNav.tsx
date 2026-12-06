import React from 'react';
import { Shirt, Sparkles, Camera, Users, Flame } from 'lucide-react';

export type ActiveTab = 'wardrobe' | 'outfit' | 'streetstyle' | 'community' | 'personal';

interface BottomNavProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenScanner: () => void;
  clothesCount: number;
  isDark?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onSelectTab,
  onOpenScanner,
  isDark = false,
}) => {
  const isOutfitActive = currentTab === 'outfit' || currentTab === 'personal';

  const tabBtnClass = (active: boolean, emerald = false) => {
    if (active) {
      if (emerald) return 'text-emerald-600 dark:text-emerald-400 font-semibold';
      return isDark ? 'text-indigo-400 font-semibold' : 'text-indigo-600 font-semibold';
    }
    return isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-indigo-600';
  };

  return (
    <nav
      aria-label="Navegación móvil"
      className={`md:hidden fixed bottom-0 inset-x-0 z-40 h-16 border-t backdrop-blur-xl transition-colors duration-200 ${
        isDark
          ? 'bg-[#0F101A]/95 border-indigo-950/90'
          : 'bg-[#FBF8F4]/95 border-indigo-100'
      }`}
    >
      <div className="grid grid-cols-5 items-center h-full max-w-md mx-auto px-1">
        <button
          type="button"
          onClick={() => onSelectTab('wardrobe')}
          className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] transition-colors ${tabBtnClass(
            currentTab === 'wardrobe'
          )}`}
        >
          <Shirt className="w-5 h-5" />
          <span>Armario</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('outfit')}
          className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] transition-colors ${tabBtnClass(
            isOutfitActive
          )}`}
        >
          <Sparkles className="w-5 h-5" />
          <span>Outfits IA</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenScanner}
            aria-label="Escanear prenda"
            className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-md bg-gradient-to-r from-indigo-600 to-rose-600 text-white active:scale-95 transition-transform"
          >
            <Camera className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('streetstyle')}
          className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] transition-colors ${tabBtnClass(
            currentTab === 'streetstyle'
          )}`}
        >
          <Flame className="w-5 h-5" />
          <span>Explorar</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('community')}
          className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-[10px] transition-colors ${tabBtnClass(
            currentTab === 'community',
            true
          )}`}
        >
          <Users className="w-5 h-5" />
          <span>Circular</span>
        </button>
      </div>
    </nav>
  );
};
