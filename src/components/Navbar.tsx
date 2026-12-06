import React from 'react';
import { User, Camera, Sun, Moon, Crown } from 'lucide-react';
import { UserProfile, UserPlan } from '../types/wardrobe';
import { ActiveTab } from './BottomNav';
import { SafeImage } from './SafeImage';

interface NavbarProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenScanner: () => void;
  onOpenLogin: () => void;
  user: UserProfile;
  userPlan: UserPlan;
  onOpenPremium: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'wardrobe', label: 'Armario' },
  { id: 'outfit', label: 'Outfits IA' },
  { id: 'streetstyle', label: 'Explorar' },
  { id: 'community', label: 'Circular' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  onOpenScanner,
  onOpenLogin,
  user,
  userPlan,
  onOpenPremium,
  theme,
  onToggleTheme,
}) => {
  const isDark = theme === 'dark';
  const isPremium = userPlan === 'premium';

  return (
    <header
      className={`sticky top-0 z-30 backdrop-blur-xl border-b transition-colors duration-200 ${
        isDark
          ? 'bg-[#0F101A]/90 border-indigo-950/80 text-slate-100'
          : 'bg-[#FBF8F4]/92 border-indigo-100 text-slate-900'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Brand wordmark with Indigo-Coral accent */}
        <button
          type="button"
          onClick={() => onSelectTab('wardrobe')}
          className="flex items-center gap-2 font-serif font-bold text-xl sm:text-2xl tracking-tight whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-indigo-600 to-rose-500" />
          <span>Tu Look</span>
        </button>

        {/* Single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.id === 'outfit'
                ? currentTab === 'outfit' || currentTab === 'personal'
                : currentTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? item.id === 'community'
                      ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                      : 'text-indigo-700 dark:text-indigo-300 font-semibold'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-100'
                    : 'text-slate-600 hover:text-indigo-700'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className={`absolute inset-x-0 -bottom-[19px] h-[2.5px] rounded-full ${
                      item.id === 'community'
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-indigo-600 to-rose-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPremium}
            title={isPremium ? 'Plan Premium activo' : 'Ver planes'}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              isPremium
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                : isDark
                ? 'text-slate-300 hover:text-amber-300 hover:bg-indigo-950/60'
                : 'text-slate-600 hover:text-amber-700 hover:bg-amber-50'
            }`}
          >
            <Crown className={`w-3.5 h-3.5 ${isPremium ? 'text-amber-500' : 'text-amber-600 dark:text-amber-400'}`} />
            <span>{isPremium ? 'Premium' : 'Gratis'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Cambiar tema claro u oscuro"
            title={isDark ? 'Modo claro' : 'Modo oscuro'}
            className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
              isDark
                ? 'text-indigo-300 hover:bg-indigo-950/70'
                : 'text-indigo-700 hover:bg-indigo-50'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenLogin}
            title="Cuenta y perfil"
            className={`h-9 px-2 sm:px-3 rounded-xl border flex items-center gap-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              isDark
                ? 'border-indigo-900 bg-[#161726] hover:border-indigo-600 text-slate-100'
                : 'border-indigo-100 bg-white hover:border-indigo-300 text-slate-800 shadow-xs'
            }`}
          >
            {user.isLoggedIn ? (
              <>
                {user.avatar ? (
                  <SafeImage
                    src={user.avatar}
                    alt={user.name}
                    fallbackLabel={user.name.charAt(0)}
                    className="w-5 h-5 rounded-md object-cover"
                  />
                ) : (
                  <span className="w-5 h-5 rounded-md bg-gradient-to-tr from-indigo-600 to-rose-500 text-white font-bold text-[10px] flex items-center justify-center">
                    {(user.name || 'U').trim().charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[90px] truncate">
                  {user.name.split(' ')[0]}
                </span>
              </>
            ) : (
              <>
                <User className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="hidden sm:inline">Entrar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenScanner}
            className="hidden sm:inline-flex h-9 px-3.5 rounded-xl text-xs font-semibold items-center gap-1.5 transition-all whitespace-nowrap bg-gradient-to-r from-indigo-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white shadow-sm"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Escanear</span>
          </button>
        </div>
      </div>
    </header>
  );
};
