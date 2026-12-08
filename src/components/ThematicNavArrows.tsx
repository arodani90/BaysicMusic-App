import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ThemeId } from '../types/music';

interface Props {
  theme: ThemeId;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
}

const ThematicCircleOrnament: React.FC<{ theme: ThemeId; direction: 'back' | 'forward' }> = ({
  theme,
  direction,
}) => {
  if (theme === 'coklat') {
    // Warm brown tree branch & leaves ornament around circular button
    return (
      <svg
        viewBox="0 0 56 56"
        className="absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] pointer-events-none"
        aria-hidden="true"
      >
        <path
          d={direction === 'back' ? 'M8,36 C6,22 14,10 28,8' : 'M48,36 C50,22 42,10 28,8'}
          stroke="#A6673A"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
        <ellipse
          cx={direction === 'back' ? '11' : '45'}
          cy="14"
          rx="4.2"
          ry="2.2"
          transform={direction === 'back' ? 'rotate(-35 11 14)' : 'rotate(35 45 14)'}
          fill="#E09356"
        />
        <ellipse
          cx={direction === 'back' ? '22' : '34'}
          cy="8"
          rx="3.6"
          ry="1.8"
          transform={direction === 'back' ? 'rotate(15 22 8)' : 'rotate(-15 34 8)'}
          fill="#C87D44"
        />
        <ellipse
          cx={direction === 'back' ? '7' : '49'}
          cy="28"
          rx="3.4"
          ry="1.8"
          transform={direction === 'back' ? 'rotate(-70 7 28)' : 'rotate(70 49 28)'}
          fill="#B9713D"
        />
      </svg>
    );
  }

  if (theme === 'hijau') {
    // Tiny white flowers & fresh grass blades ornament
    return (
      <svg
        viewBox="0 0 56 56"
        className="absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] pointer-events-none"
        aria-hidden="true"
      >
        <path
          d={direction === 'back' ? 'M10,44 Q6,30 10,18' : 'M46,44 Q50,30 46,18'}
          stroke="#4ED68A"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={direction === 'back' ? 'M14,47 Q13,36 18,28' : 'M42,47 Q43,36 38,28'}
          stroke="#2FA866"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
        {/* Tiny white flower */}
        <g transform={direction === 'back' ? 'translate(10,16)' : 'translate(46,16)'}>
          <circle cx="0" cy="-3.2" r="2.2" fill="#FFFFFF" />
          <circle cx="3.2" cy="0" r="2.2" fill="#FFFFFF" />
          <circle cx="0" cy="3.2" r="2.2" fill="#FFFFFF" />
          <circle cx="-3.2" cy="0" r="2.2" fill="#FFFFFF" />
          <circle cx="0" cy="0" r="1.6" fill="#FACC15" />
        </g>
        <g transform={direction === 'back' ? 'translate(38,47) scale(0.8)' : 'translate(18,47) scale(0.8)'}>
          <circle cx="0" cy="-3" r="2" fill="#FFFFFF" />
          <circle cx="3" cy="0" r="2" fill="#FFFFFF" />
          <circle cx="0" cy="3" r="2" fill="#FFFFFF" />
          <circle cx="-3" cy="0" r="2" fill="#FFFFFF" />
          <circle cx="0" cy="0" r="1.5" fill="#FDE047" />
        </g>
      </svg>
    );
  }

  if (theme === 'biru') {
    // Biru: beach sand grains & ocean wave ripples
    return (
      <svg
        viewBox="0 0 56 56"
        className="absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] pointer-events-none"
        aria-hidden="true"
      >
        <path
          d="M8,41 Q18,36 28,41 T48,41"
          stroke="#62D0FF"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d="M12,12 Q22,8 32,12"
          stroke="#8AE0FF"
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
          opacity="0.8"
        />
        {/* Sand grains */}
        <circle cx={direction === 'back' ? '12' : '44'} cy="47" r="1.6" fill="#E8C994" />
        <circle cx={direction === 'back' ? '18' : '38'} cy="49" r="1.3" fill="#D4B074" />
        <circle cx={direction === 'back' ? '24' : '32'} cy="47" r="1.4" fill="#F1D6A7" />
      </svg>
    );
  }

  if (theme === 'hitam-putih') {
    // Hitam Putih: monochrome racing track curb arc & mini checkered squares
    return (
      <svg
        viewBox="0 0 56 56"
        className="absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] pointer-events-none"
        aria-hidden="true"
      >
        <path
          d={direction === 'back' ? 'M8,36 C6,20 16,9 30,7' : 'M48,36 C50,20 40,9 26,7'}
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeDasharray="4 3"
          fill="none"
          strokeLinecap="round"
          opacity="0.85"
        />
        <g transform={direction === 'back' ? 'translate(8,40)' : 'translate(38,40)'}>
          <rect x="0" y="0" width="4" height="4" fill="#FFFFFF" />
          <rect x="4" y="0" width="4" height="4" fill="#18181B" />
          <rect x="0" y="4" width="4" height="4" fill="#18181B" />
          <rect x="4" y="4" width="4" height="4" fill="#FFFFFF" />
        </g>
      </svg>
    );
  }

  // Merah Hitam: crimson dark blood arc + mini skull ornament
  return (
    <svg
      viewBox="0 0 56 56"
      className="absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] pointer-events-none"
      aria-hidden="true"
    >
      <path
        d={direction === 'back' ? 'M8,36 C6,20 16,9 30,7' : 'M48,36 C50,20 40,9 26,7'}
        stroke="#EF4444"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        opacity="0.9"
      />
      <g transform={direction === 'back' ? 'translate(7,39)' : 'translate(39,39)'}>
        <circle cx="5" cy="4.5" r="4" fill="#FEE2E2" />
        <rect x="3" y="7.5" width="4" height="2.2" rx="1" fill="#FEE2E2" />
        <circle cx="3.6" cy="4.5" r="1" fill="#450A0A" />
        <circle cx="6.4" cy="4.5" r="1" fill="#450A0A" />
      </g>
    </svg>
  );
};

export const ThematicNavArrows: React.FC<Props> = ({
  theme,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
}) => {
  const baseCircle =
    theme === 'coklat'
      ? 'bg-[#462919]/90 border-[#D98E55]/45 text-[#FAF3EB] hover:bg-[#5B3621]'
      : theme === 'hijau'
      ? 'bg-[#173D2A]/90 border-[#6CE09C]/45 text-[#F2FBF5] hover:bg-[#1E5037]'
      : theme === 'biru'
      ? 'bg-[#10385B]/90 border-[#64C4ED]/45 text-[#F0F9FF] hover:bg-[#164B78]'
      : theme === 'hitam-putih'
      ? 'bg-[#18181C]/95 border-white/50 text-white hover:bg-[#2A2A32]'
      : 'bg-[#29080E]/95 border-[#EF4444]/55 text-[#FEE2E2] hover:bg-[#450A0A]';

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <button
        type="button"
        onClick={onBack}
        disabled={!canGoBack}
        aria-label="Halaman sebelumnya"
        title="Kembali"
        className={`relative w-11 h-11 rounded-full border flex items-center justify-center transition-all ${baseCircle} ${
          !canGoBack ? 'opacity-40 cursor-not-allowed' : 'active:scale-95 shadow-md'
        }`}
      >
        <ThematicCircleOrnament theme={theme} direction="back" />
        <ArrowLeft className="w-4 h-4 relative z-10" />
      </button>

      <button
        type="button"
        onClick={onForward}
        disabled={!canGoForward}
        aria-label="Halaman berikutnya"
        title="Maju"
        className={`relative w-11 h-11 rounded-full border flex items-center justify-center transition-all ${baseCircle} ${
          !canGoForward ? 'opacity-40 cursor-not-allowed' : 'active:scale-95 shadow-md'
        }`}
      >
        <ThematicCircleOrnament theme={theme} direction="forward" />
        <ArrowRight className="w-4 h-4 relative z-10" />
      </button>
    </div>
  );
};
