import React, { useState } from 'react';
import {
  Lock,
  Mail,
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  Mountain,
  Flower2,
  Waves,
  Flag,
  Skull,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ThemeId, UserAccount } from '../types/music';
import { THEMES } from '../data/themes';
import { AnimatedThemeBackground } from './AnimatedThemeBackground';
import { BaysicHeadphoneLogo } from './BaysicHeadphoneLogo';

interface QuickAccountConfig {
  name: string;
  email: string;
  initials: string;
  password: string;
}

const QUICK_ACCOUNTS: QuickAccountConfig[] = [
  {
    name: 'Arodani Arif Wicaksono',
    email: 'Daniby1MIN@gmail.com',
    initials: 'AA',
    password: '476',
  },
  {
    name: 'Fernanda Rahadiyanti',
    email: 'Nandaby1MIN@gmail.com',
    initials: 'FR',
    password: '480',
  },
  {
    name: 'Tria Yuliana',
    email: 'triaby1MIN@gmail.com',
    initials: 'TY',
    password: '495',
  },
];

const RESERVED_PASSWORDS = new Set(['476', '480', '495']);

function getInitialsFromEmail(email: string): string {
  const local = email.split('@')[0] || 'BM';
  const cleaned = local.replace(/[^a-zA-Z0-9]/g, '');
  if (cleaned.length >= 2) return cleaned.slice(0, 2).toUpperCase();
  return (cleaned[0] || 'B').toUpperCase();
}

function getDisplayNameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'Pengguna';
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

interface Props {
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onLoginSuccess: (account: UserAccount) => void;
}

export const LoginPage: React.FC<Props> = ({ theme, onChangeTheme, onLoginSuccess }) => {
  const tokens = THEMES[theme];
  const [selectedQuickEmail, setSelectedQuickEmail] = useState<string | null>(null);
  const [quickPassword, setQuickPassword] = useState('');
  const [showQuickPass, setShowQuickPass] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  const [customEmail, setCustomEmail] = useState('');
  const [customPassword, setCustomPassword] = useState('');
  const [showCustomPass, setShowCustomPass] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const handleSelectQuick = (email: string) => {
    if (selectedQuickEmail === email) return;
    setSelectedQuickEmail(email);
    setQuickPassword('');
    setShowQuickPass(false);
    setQuickError(null);
    setCustomError(null);
  };

  const handleQuickSubmit = (e: React.FormEvent, acc: QuickAccountConfig) => {
    e.preventDefault();
    setQuickError(null);
    const trimmedPass = quickPassword.trim();
    if (!trimmedPass || trimmedPass !== acc.password) {
      setQuickError('Password tidak sesuai untuk akun yang dipilih.');
      return;
    }
    onLoginSuccess({
      name: acc.name,
      email: acc.email,
      initials: acc.initials,
      isQuickAccount: true,
    });
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);

    const trimmedPass = customPassword.trim();
    const emailTrimmed = customEmail.trim();

    if (!emailTrimmed || !/^[^\s@]+@gmail\.com$/i.test(emailTrimmed)) {
      setCustomError('Masukkan alamat email @gmail.com yang valid.');
      return;
    }

    // If user manually typed one of the 3 quick emails in custom box, enforce its exclusive password
    const matchingQuick = QUICK_ACCOUNTS.find(
      (q) => q.email.toLowerCase() === emailTrimmed.toLowerCase()
    );
    if (matchingQuick) {
      if (trimmedPass !== matchingQuick.password) {
        setCustomError('Password tidak sesuai untuk akun Gmail tersebut.');
        return;
      }
      onLoginSuccess({
        name: matchingQuick.name,
        email: matchingQuick.email,
        initials: matchingQuick.initials,
        isQuickAccount: true,
      });
      return;
    }

    // Validate integer password 473..496 while keeping 476, 480, 495 strictly exclusive to Dani, Nanda, Tria
    if (!/^\d+$/.test(trimmedPass)) {
      setCustomError('Password tidak valid. Silakan periksa kembali.');
      return;
    }

    const num = Number(trimmedPass);
    if (num < 473 || num > 496 || RESERVED_PASSWORDS.has(trimmedPass)) {
      setCustomError('Password tidak valid untuk akun Gmail ini.');
      return;
    }

    onLoginSuccess({
      name: getDisplayNameFromEmail(emailTrimmed),
      email: emailTrimmed,
      initials: getInitialsFromEmail(emailTrimmed),
      isQuickAccount: false,
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 relative">
      <AnimatedThemeBackground theme={theme} />

      <div className="w-full max-w-md relative z-10">
        {/* Top Theme Selector Strip */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
          {([
            { id: 'coklat', label: 'Coklat', icon: <Mountain className="w-3.5 h-3.5" /> },
            { id: 'hijau', label: 'Hijau', icon: <Flower2 className="w-3.5 h-3.5" /> },
            { id: 'biru', label: 'Biru', icon: <Waves className="w-3.5 h-3.5" /> },
            { id: 'hitam-putih', label: 'Hitam Putih', icon: <Flag className="w-3.5 h-3.5" /> },
            { id: 'merah-hitam', label: 'Merah Hitam', icon: <Skull className="w-3.5 h-3.5" /> },
          ] as Array<{ id: ThemeId; label: string; icon: React.ReactNode }>).map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTheme(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-display font-bold transition-all min-h-[38px] border ${
                  active
                    ? `${tokens.accentBg} text-white border-white/30 ${tokens.accentGlow}`
                    : `bg-black/35 md:backdrop-blur-md ${tokens.borderSubtle} ${tokens.textSecondary} hover:bg-black/45`
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Brand Hero Header with Animated Logo & Ambient 5-Theme Aura */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-5"
        >
          <div className="relative inline-flex items-center justify-center mb-3">
            <span
              aria-hidden="true"
              className="absolute w-24 h-24 rounded-full opacity-40 animate-pulse pointer-events-none"
              style={{
                background:
                  'conic-gradient(from 0deg, #E09356, #42D483, #38BDF8, #F4F4F5, #EF4444, #E09356)',
                WebkitMaskImage: 'radial-gradient(circle, black 25%, transparent 70%)',
                maskImage: 'radial-gradient(circle, black 25%, transparent 70%)',
              }}
            />
            <div
              className={`relative inline-flex items-center justify-center w-20 h-20 ${tokens.cardRadius} ${tokens.heroBannerBg} md:backdrop-blur-xl ${tokens.accentGlow} border ${tokens.borderSubtle}`}
            >
              <BaysicHeadphoneLogo className="w-13 h-13" animated />
            </div>
          </div>
          <h1 className={`font-display text-3xl sm:text-4xl font-extrabold tracking-tight ${tokens.textPrimary}`}>
            Baysic Music
          </h1>
          <p className={`mt-1 text-xs sm:text-sm ${tokens.textSecondary}`}>
            Masuk dengan akun Gmail Anda untuk mulai mendengarkan
          </p>
        </motion.div>

        {/* Main Elevated Login Card with Smooth Entrance */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className={`${tokens.cardRadius} ${tokens.heroBannerBg} border ${tokens.borderSubtle} p-5 sm:p-6 md:backdrop-blur-xl space-y-5 shadow-2xl`}
        >
          {/* 3 Quick-Select Accounts */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className={`w-4 h-4 ${tokens.accentText}`} />
                <h2 className={`font-display text-sm sm:text-base font-bold ${tokens.textPrimary}`}>
                  Pilih Akun Cepat
                </h2>
              </div>
              {/* Subtle animated music equalizer indicator */}
              <div aria-hidden="true" className="flex items-end gap-0.5 h-3.5">
                {[55, 95, 65, 85].map((h, i) => (
                  <span
                    key={i}
                    className={`w-1 rounded-full ${tokens.accentBg} opacity-80 animate-pulse`}
                    style={{
                      height: `${h}%`,
                      animationDelay: `${i * 140}ms`,
                      animationDuration: '1s',
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              {QUICK_ACCOUNTS.map((acc) => {
                const isSelected = selectedQuickEmail === acc.email;
                return (
                  <div
                    key={acc.email}
                    className={`rounded-2xl border transition-colors overflow-hidden ${
                      isSelected
                        ? `${tokens.accentSoftBg} border-white/40 shadow-lg`
                        : `bg-black/30 ${tokens.borderSubtle} ${tokens.surfaceHover}`
                    }`}
                  >
                    {/* Clickable Account Row */}
                    <button
                      type="button"
                      onClick={() => handleSelectQuick(acc.email)}
                      className="w-full flex items-center gap-3.5 p-3.5 text-left min-h-[62px]"
                    >
                      <div
                        className={`w-11 h-11 rounded-full ${tokens.avatarBg} ${tokens.avatarText} flex items-center justify-center font-display font-bold text-sm shrink-0 border border-white/20 shadow-md`}
                      >
                        {acc.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`font-display text-sm font-bold truncate ${tokens.textPrimary}`}>
                          {acc.name}
                        </div>
                        <div className={`text-xs truncate ${tokens.textMuted}`}>{acc.email}</div>
                      </div>
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform ${
                          isSelected
                            ? `${tokens.accentBg} text-white rotate-180`
                            : `bg-black/25 ${tokens.textMuted}`
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </span>
                    </button>

                    {/* Inline Password Input directly inside clicked account */}
                    <AnimatePresence initial={false}>
                      {isSelected && (
                        <motion.form
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          onSubmit={(e) => handleQuickSubmit(e, acc)}
                          className="px-3.5 pb-4 pt-2 border-t border-white/10 space-y-3"
                        >
                          <div>
                            <label className={`block text-[11px] font-semibold mb-1.5 ${tokens.textSecondary}`}>
                              Password
                            </label>
                            <div className="relative">
                              <Lock className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${tokens.textMuted}`} />
                              <input
                                type={showQuickPass ? 'text' : 'password'}
                                value={quickPassword}
                                onChange={(e) => {
                                  setQuickPassword(e.target.value);
                                  setQuickError(null);
                                }}
                                placeholder="Password"
                                autoFocus
                                className={`w-full h-11 pl-10 pr-11 rounded-xl bg-black/35 border ${tokens.borderSubtle} text-sm ${tokens.textPrimary} placeholder:text-white/35 focus:outline-none focus:ring-2 ${tokens.accentRing}`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowQuickPass((v) => !v)}
                                aria-label={showQuickPass ? 'Sembunyikan password' : 'Lihat password'}
                                className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center ${tokens.textMuted} hover:text-white`}
                              >
                                {showQuickPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>

                          {quickError && (
                            <div
                              role="alert"
                              className="text-xs font-medium text-rose-200 bg-rose-950/65 border border-rose-400/35 rounded-xl px-3.5 py-2.5"
                            >
                              {quickError}
                            </div>
                          )}

                          <button
                            type="submit"
                            className={`w-full h-11 rounded-xl ${tokens.accentBg} ${tokens.accentBgHover} text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg`}
                          >
                            <span>Masuk ke Akun Ini</span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </motion.form>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct Custom Gmail Section Right Below the 3 Accounts */}
          <div className="pt-4 border-t border-white/15">
            <div className="flex items-center gap-2 mb-3">
              <Mail className={`w-4 h-4 ${tokens.accentText}`} />
              <h3 className={`font-display text-xs sm:text-sm font-bold ${tokens.textPrimary}`}>
                Gmail Lainnya
              </h3>
            </div>
            <form onSubmit={handleCustomSubmit} className="space-y-3">
              <div className="relative">
                <Mail className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${tokens.textMuted}`} />
                <input
                  type="email"
                  value={customEmail}
                  onFocus={() => setSelectedQuickEmail(null)}
                  onChange={(e) => {
                    setCustomEmail(e.target.value);
                    setCustomError(null);
                  }}
                  placeholder="nama@gmail.com"
                  autoComplete="email"
                  className={`w-full h-11 pl-10 pr-4 rounded-xl bg-black/30 border ${tokens.borderSubtle} text-sm ${tokens.textPrimary} placeholder:text-white/35 focus:outline-none focus:ring-2 ${tokens.accentRing} transition-shadow`}
                />
              </div>

              <div className="relative">
                <Lock className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${tokens.textMuted}`} />
                <input
                  type={showCustomPass ? 'text' : 'password'}
                  value={customPassword}
                  onFocus={() => setSelectedQuickEmail(null)}
                  onChange={(e) => {
                    setCustomPassword(e.target.value);
                    setCustomError(null);
                  }}
                  placeholder="Password"
                  className={`w-full h-11 pl-10 pr-11 rounded-xl bg-black/30 border ${tokens.borderSubtle} text-sm ${tokens.textPrimary} placeholder:text-white/35 focus:outline-none focus:ring-2 ${tokens.accentRing} transition-shadow`}
                />
                <button
                  type="button"
                  onClick={() => setShowCustomPass((v) => !v)}
                  aria-label={showCustomPass ? 'Sembunyikan password' : 'Lihat password'}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center ${tokens.textMuted} hover:text-white`}
                >
                  {showCustomPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {customError && (
                <div
                  role="alert"
                  className="text-xs font-medium text-rose-200 bg-rose-950/65 border border-rose-400/35 rounded-xl px-3.5 py-2.5"
                >
                  {customError}
                </div>
              )}

              <button
                type="submit"
                className={`w-full h-11 rounded-xl ${tokens.accentBg} ${tokens.accentBgHover} text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] shadow-lg`}
              >
                <span>Masuk ke Baysic Music</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </motion.div>

        {/* Bottom Produce Credit */}
        <div className="mt-5 text-center">
          <p className={`text-xs font-display font-semibold tracking-wide ${tokens.textSecondary}`}>
            Produce By Ardni · Nanda · Tria
          </p>
        </div>
      </div>
    </div>
  );
};
