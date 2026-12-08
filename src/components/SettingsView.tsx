import React from 'react';
import { Check, Mountain, Flower2, Waves, Flag, Skull, LogOut } from 'lucide-react';
import { ThemeId, UserAccount } from '../types/music';
import { THEMES } from '../data/themes';

interface Props {
  theme: ThemeId;
  user: UserAccount;
  onChangeTheme: (theme: ThemeId) => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<Props> = ({ theme, user, onChangeTheme, onLogout }) => {
  const tokens = THEMES[theme];

  const themeOptions: Array<{
    id: ThemeId;
    title: string;
    description: string;
    previewBg: string;
    icon: React.ReactNode;
    accentLine: string;
  }> = [
    {
      id: 'coklat',
      title: 'Tema Coklat (Nuansa Pegunungan)',
      description: 'Gradasi coklat hangat dengan siluet pegunungan, ranting pohon, dan dedaunan yang bergerak halus.',
      previewBg: 'from-[#4B2C1B] via-[#6D4127] to-[#24140B]',
      icon: <Mountain className="w-6 h-6 text-[#F5B782]" />,
      accentLine: 'bg-[#E09356]',
    },
    {
      id: 'hijau',
      title: 'Tema Hijau (Nuansa Padang Rumput)',
      description: 'Latar hijau segar dengan padang rumput serta animasi bunga putih kecil dan dedaunan bergoyang lembut.',
      previewBg: 'from-[#18472F] via-[#256D49] to-[#0D2618]',
      icon: <Flower2 className="w-6 h-6 text-[#82EBB0]" />,
      accentLine: 'bg-[#54D68B]',
    },
    {
      id: 'biru',
      title: 'Tema Biru (Nuansa Pantai)',
      description: 'Latar biru cerah dengan elemen pasir pantai, pohon kelapa, ombak laut, dan awan bergerak perlahan.',
      previewBg: 'from-[#0E436E] via-[#17649E] to-[#08223A]',
      icon: <Waves className="w-6 h-6 text-[#7DD7FF]" />,
      accentLine: 'bg-[#4EC2FF]',
    },
    {
      id: 'hitam-putih',
      title: 'Tema Hitam Putih (Nuansa Arena Balap)',
      description: 'Latar monokrom arena balap sirkuit dengan garis lintasan, bendera finis kotak-kotak, efek kecepatan, dan mobil balap.',
      previewBg: 'from-[#27272A] via-[#141418] to-[#050507]',
      icon: <Flag className="w-6 h-6 text-white" />,
      accentLine: 'bg-white',
    },
    {
      id: 'merah-hitam',
      title: 'Tema Merah Hitam (Nuansa Dark Blood)',
      description: 'Latar merah darah gelap dengan aksen tengkorak gothic, efek bara api, dan animasi ghost melayang.',
      previewBg: 'from-[#7F1D1D] via-[#3A080E] to-[#0A0103]',
      icon: <Skull className="w-6 h-6 text-[#FCA5A5]" />,
      accentLine: 'bg-[#EF4444]',
    },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${tokens.textPrimary}`}>
          Pengaturan
        </h2>
        <p className={`text-sm mt-1 ${tokens.textSecondary}`}>
          Ubah nuansa tampilan alam beranimasi dan kelola akun yang sedang aktif
        </p>
      </div>

      {/* Animated Themes Selector */}
      <section className={`${tokens.cardRadius} ${tokens.heroBannerBg} border ${tokens.borderSubtle} p-5 sm:p-6 space-y-4`}>
        <h3 className={`font-display text-base font-bold ${tokens.textPrimary}`}>
          Pilih Tema Tampilan Beranimasi
        </h3>

        <div className="space-y-3">
          {themeOptions.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTheme(opt.id)}
                className={`w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all min-h-[80px] ${
                  active
                    ? `${tokens.accentSoftBg} border-white/40 shadow-lg`
                    : `bg-black/25 ${tokens.borderSubtle} ${tokens.surfaceHover}`
                }`}
              >
                <div
                  className={`relative w-14 h-14 rounded-2xl bg-gradient-to-br ${opt.previewBg} flex items-center justify-center border border-white/20 shrink-0 overflow-hidden shadow-md`}
                >
                  {opt.icon}
                  <span className={`absolute bottom-0 inset-x-0 h-1 ${opt.accentLine}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className={`font-display text-sm font-bold ${tokens.textPrimary}`}>
                    {opt.title}
                  </div>
                  <div className={`text-xs mt-1 leading-relaxed ${tokens.textSecondary}`}>
                    {opt.description}
                  </div>
                </div>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    active ? `${tokens.accentBg} text-white shadow` : 'border border-white/25'
                  }`}
                >
                  {active && <Check className="w-4 h-4" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Account Info with Logout / Switch Account Button + Produce Credit */}
      <section className={`${tokens.cardRadius} ${tokens.surfaceBg} border ${tokens.borderSubtle} p-5 sm:p-6 space-y-5`}>
        <h3 className={`font-display text-base font-bold ${tokens.textPrimary}`}>
          Informasi Akun
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-black/25 border border-white/10">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-full ${tokens.avatarBg} ${tokens.avatarText} flex items-center justify-center font-display font-bold text-sm shrink-0 border border-white/20 shadow`}
            >
              {user.initials}
            </div>
            <div className="min-w-0">
              <div className={`font-display text-sm font-bold truncate ${tokens.textPrimary}`}>
                {user.name}
              </div>
              <div className={`text-xs truncate ${tokens.textMuted}`}>{user.email}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/35 text-rose-100 text-xs font-display font-bold transition-colors shrink-0 min-h-[42px]"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout / Ganti Akun</span>
          </button>
        </div>

        <div className="pt-3 border-t border-white/10 text-center sm:text-left">
          <p className={`text-xs font-display font-semibold tracking-wide ${tokens.textSecondary}`}>
            Produce By Ardni · Nanda · Tria
          </p>
        </div>
      </section>
    </div>
  );
};
