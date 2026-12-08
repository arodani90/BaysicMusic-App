import React, { useEffect } from 'react';
import { Mountain, Flower2, Waves, Flag, Skull } from 'lucide-react';
import { ThemeId } from '../types/music';
import { THEMES } from '../data/themes';
import { AnimatedThemeBackground } from './AnimatedThemeBackground';
import { BaysicHeadphoneLogo } from './BaysicHeadphoneLogo';

interface Props {
  theme: ThemeId;
  onFinish: () => void;
}

export const SplashScreen: React.FC<Props> = ({ theme, onFinish }) => {
  const tokens = THEMES[theme];

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onFinish();
    }, 2400);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 overflow-hidden">
      <AnimatedThemeBackground theme={theme} />

      <div className="anim-splash-rise relative flex flex-col items-center text-center max-w-md w-full">
        {/* Animated 5-Theme Multi-Color Headphone Loading Screen Centerpiece */}
        <div className="relative mb-7 flex items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute w-36 h-36 rounded-full opacity-45 animate-pulse pointer-events-none"
            style={{
              background:
                'conic-gradient(from 0deg, #C87D44, #2FA866, #1E96D8, #FFFFFF, #DC2626, #C87D44)',
              WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 72%)',
              maskImage: 'radial-gradient(circle, black 20%, transparent 72%)',
            }}
          />
          <div
            className={`relative w-26 h-26 ${tokens.cardRadius} ${tokens.heroBannerBg} md:backdrop-blur-xl ${tokens.accentGlow} flex items-center justify-center border ${tokens.borderSubtle}`}
          >
            <BaysicHeadphoneLogo className="w-16 h-16" animated />
          </div>
        </div>

        {/* Theme badge */}
        <div
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-black/30 border ${tokens.borderSubtle} text-xs font-medium ${tokens.accentText} mb-4`}
        >
          {theme === 'coklat' && <Mountain className="w-3.5 h-3.5" />}
          {theme === 'hijau' && <Flower2 className="w-3.5 h-3.5" />}
          {theme === 'biru' && <Waves className="w-3.5 h-3.5" />}
          {theme === 'hitam-putih' && <Flag className="w-3.5 h-3.5" />}
          {theme === 'merah-hitam' && <Skull className="w-3.5 h-3.5" />}
          <span>{tokens.label}</span>
        </div>

        <h1 className={`font-display text-4xl sm:text-5xl font-extrabold tracking-tight ${tokens.textPrimary}`}>
          Baysic Music
        </h1>

        <p className={`mt-3 text-sm sm:text-base max-w-xs leading-relaxed ${tokens.textSecondary}`}>
          Menghubungkan nada, lirik presisi, dan harmoni alam dalam satu pemutar musik
        </p>

        {/* Harmonic Equalizer Bars */}
        <div aria-hidden="true" className="mt-6 flex items-end justify-center gap-1.5 h-6">
          {[45, 85, 60, 100, 70, 90, 50].map((h, idx) => (
            <span
              key={idx}
              className={`w-1.5 rounded-full ${tokens.accentBg} opacity-85 animate-pulse`}
              style={{
                height: `${h}%`,
                animationDelay: `${idx * 120}ms`,
                animationDuration: '1.1s',
              }}
            />
          ))}
        </div>

        {/* Smooth progress bar */}
        <div className="mt-6 w-56 h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div className={`h-full w-full rounded-full ${tokens.accentBg} anim-splash-bar`} />
        </div>

        <button
          type="button"
          onClick={onFinish}
          className={`mt-6 px-5 py-2.5 rounded-xl bg-black/25 hover:bg-black/40 border ${tokens.borderSubtle} text-xs font-semibold ${tokens.textPrimary} transition-colors min-h-[44px]`}
        >
          Masuk Sekarang
        </button>
      </div>
    </div>
  );
};
