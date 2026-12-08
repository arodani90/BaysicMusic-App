import React from 'react';
import { X, Home, Disc, Heart, History, Settings, LogOut } from 'lucide-react';
import { NavView, ThemeId, UserAccount } from '../types/music';
import { THEMES } from '../data/themes';
import { BaysicHeadphoneLogo } from './BaysicHeadphoneLogo';

interface Props {
  isOpen: boolean;
  theme: ThemeId;
  user: UserAccount;
  currentView: NavView;
  favoritesCount: number;
  recentCount: number;
  onClose: () => void;
  onNavigate: (view: NavView) => void;
  onLogout: () => void;
}

export const SidebarDrawer: React.FC<Props> = ({
  isOpen,
  theme,
  user,
  currentView,
  favoritesCount,
  recentCount,
  onClose,
  onNavigate,
  onLogout,
}) => {
  const tokens = THEMES[theme];

  if (!isOpen) return null;

  const navItems: Array<{
    label: string;
    view: NavView;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { label: 'Beranda', view: { type: 'home' }, icon: <Home className="w-5 h-5" /> },
    { label: 'Album', view: { type: 'albums' }, icon: <Disc className="w-5 h-5" /> },
    {
      label: 'Lagu Favorit',
      view: { type: 'favorites' },
      icon: <Heart className="w-5 h-5" />,
      count: favoritesCount,
    },
    {
      label: 'Terakhir Diputar',
      view: { type: 'recent' },
      icon: <History className="w-5 h-5" />,
      count: recentCount,
    },
    { label: 'Pengaturan', view: { type: 'settings' }, icon: <Settings className="w-5 h-5" /> },
  ];

  const isActive = (v: NavView) => v.type === currentView.type;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/65 md:backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside
        className={`relative z-10 w-76 max-w-[85vw] h-full ${tokens.surfaceElevated} border-r ${tokens.borderSubtle} flex flex-col justify-between p-5 shadow-2xl overflow-y-auto`}
      >
        <div>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <span className={`relative w-9 h-9 rounded-xl ${tokens.heroBannerBg} border ${tokens.borderSubtle} flex items-center justify-center shadow overflow-hidden`}>
                <span
                  aria-hidden="true"
                  className="absolute inset-0 opacity-35 animate-pulse pointer-events-none"
                  style={{
                    background:
                      'conic-gradient(from 0deg, #E09356, #42D483, #38BDF8, #F4F4F5, #EF4444, #E09356)',
                    WebkitMaskImage: 'radial-gradient(circle, black 25%, transparent 72%)',
                    maskImage: 'radial-gradient(circle, black 25%, transparent 72%)',
                  }}
                />
                <BaysicHeadphoneLogo className="relative z-10 w-6 h-6" animated />
              </span>
              <span className={`font-display text-xl font-extrabold tracking-tight ${tokens.textPrimary}`}>
                Baysic Music
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup menu"
              className={`w-11 h-11 rounded-full flex items-center justify-center ${tokens.surfaceHover} ${tokens.textPrimary}`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Account Card (no profile photo label, theme-adapted initials avatar) */}
          <div className={`flex items-center gap-3 p-3 rounded-2xl bg-black/20 border ${tokens.borderSubtle} mb-6`}>
            <div
              className={`w-11 h-11 rounded-full ${tokens.avatarBg} ${tokens.avatarText} flex items-center justify-center font-display font-bold text-sm shrink-0`}
            >
              {user.initials}
            </div>
            <div className="min-w-0">
              <div className={`text-sm font-semibold truncate ${tokens.textPrimary}`}>
                {user.name}
              </div>
              <div className={`text-xs truncate ${tokens.textMuted}`}>{user.email}</div>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = isActive(item.view);
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    onNavigate(item.view);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors min-h-[46px] ${
                    active
                      ? `${tokens.accentBg} text-white shadow-md`
                      : `${tokens.textSecondary} ${tokens.surfaceHover}`
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span className={`text-xs font-mono-nums ${active ? 'text-white/90' : tokens.textMuted}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-5 border-t border-white/10 space-y-4">
          <div className="text-xs">
            <p className={`font-display font-semibold tracking-wide ${tokens.textSecondary}`}>
              Produce By Ardni · Nanda · Tria
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium bg-black/20 hover:bg-rose-950/60 text-rose-200 transition-colors min-h-[44px]`}
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
