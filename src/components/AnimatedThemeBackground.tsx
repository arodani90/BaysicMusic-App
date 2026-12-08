import React from 'react';
import { ThemeId } from '../types/music';
import { THEMES } from '../data/themes';

interface Props {
  theme: ThemeId;
}

export const AnimatedThemeBackground: React.FC<Props> = React.memo(({ theme }) => {
  const tokens = THEMES[theme];

  return (
    <div
      aria-hidden="true"
      style={{ contain: 'strict' }}
      className={`fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b ${tokens.pageBg} transition-colors duration-700 pointer-events-none select-none`}
    >
      {theme === 'coklat' && (
        <div className="absolute inset-0">
          {/* Warm atmospheric mountain sunset glow (pure radial gradient, zero GPU blur) */}
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-[920px] h-[440px] rounded-full opacity-25"
            style={{ background: 'radial-gradient(circle, rgba(232,155,94,0.65) 0%, rgba(232,155,94,0.18) 42%, transparent 72%)' }}
          />
          <div
            className="hidden sm:block absolute top-1/3 -left-24 w-[420px] h-[420px] rounded-full opacity-15"
            style={{ background: 'radial-gradient(circle, rgba(200,125,68,0.6) 0%, transparent 70%)' }}
          />

          {/* Warm sunset orb behind mountain ridge */}
          <div
            className="hidden sm:block absolute bottom-[38%] right-[14%] w-28 h-28 rounded-full opacity-25"
            style={{ background: 'radial-gradient(circle, #FFD2A1 0%, #D98245 65%, transparent 100%)' }}
          />

          {/* Mountain silhouettes */}
          <svg
            viewBox="0 0 1440 520"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-[58%] opacity-50"
          >
            <path
              d="M0,360 L180,210 L350,310 L560,140 L760,290 L980,170 L1210,280 L1440,160 L1440,520 L0,520 Z"
              fill="#4B2E1E"
            />
            <path
              d="M0,410 L210,270 L420,370 L650,220 L890,350 L1140,235 L1440,340 L1440,520 L0,520 Z"
              fill="#372014"
            />
            <path
              d="M0,450 L290,345 L540,420 L820,320 L1080,415 L1440,345 L1440,520 L0,520 Z"
              fill="#22130B"
            />
          </svg>

          {/* Swaying forest silhouettes & branches */}
          <svg
            viewBox="0 0 400 320"
            className="absolute bottom-0 left-0 w-64 md:w-96 opacity-45 anim-sway-gentle"
          >
            <path d="M40,320 L58,180 L76,320 Z" fill="#2A170D" />
            <path d="M58,210 L18,240 M58,195 L98,225 M58,175 L28,195" stroke="#5A3722" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="20" cy="238" r="14" fill="#8C5430" opacity="0.65" />
            <circle cx="96" cy="222" r="16" fill="#A7683E" opacity="0.6" />
            <circle cx="48" cy="160" r="22" fill="#784627" opacity="0.7" />
          </svg>

          <svg
            viewBox="0 0 360 280"
            className="absolute top-0 right-0 w-56 md:w-80 opacity-40 anim-sway-gentle"
            style={{ animationDelay: '-2s' }}
          >
            <path d="M360,0 C285,35 235,62 180,108" stroke="#8C5633" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M270,45 C255,75 238,95 215,112" stroke="#784627" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="238" cy="70" rx="14" ry="7" transform="rotate(-25 238 70)" fill="#C87D44" opacity="0.75" />
            <ellipse cx="198" cy="102" rx="13" ry="6" transform="rotate(18 198 102)" fill="#DFA16E" opacity="0.7" />
            <ellipse cx="305" cy="36" rx="16" ry="7" transform="rotate(-40 305 36)" fill="#B56D3B" opacity="0.7" />
          </svg>

          {/* Drifting warm autumn leaves */}
          {[
            { left: 6, size: 'w-5 h-5', color: '#E89B5E', dur: 11.5, delay: -1.5 },
            { left: 18, size: 'w-6 h-6', color: '#C96E35', dur: 14.2, delay: -5.1 },
            { left: 31, size: 'w-4 h-4', color: '#F0B67D', dur: 12.8, delay: -8.3 },
            { left: 45, size: 'w-6 h-6', color: '#B85D2A', dur: 15.0, delay: -3.2 },
            { left: 58, size: 'w-5 h-5', color: '#E28E4E', dur: 13.4, delay: -9.6 },
            { left: 72, size: 'w-6 h-6', color: '#D47B3E', dur: 12.2, delay: -4.4 },
            { left: 84, size: 'w-5 h-5', color: '#F2BF8B', dur: 14.8, delay: -7.0 },
            { left: 93, size: 'w-4 h-4', color: '#C46832', dur: 11.8, delay: -2.1 },
          ].map((leaf, idx) => (
            <svg
              key={leaf.left}
              viewBox="0 0 24 24"
              className={`absolute top-0 ${leaf.size} anim-leaf-drift ${idx >= 4 ? 'hidden sm:block' : ''}`}
              style={{
                left: `${leaf.left}%`,
                animationDelay: `${leaf.delay}s`,
                animationDuration: `${leaf.dur}s`,
              }}
            >
              <path
                d="M12 2 C16 6 20 11 16 16 C14 19 12 21 12 22 C12 21 10 19 8 16 C4 11 8 6 12 2 Z"
                fill={leaf.color}
                opacity="0.7"
              />
              <path d="M12 5 L12 20" stroke="#7A3A18" strokeWidth="1" opacity="0.55" />
            </svg>
          ))}
        </div>
      )}

      {theme === 'hijau' && (
        <div className="absolute inset-0">
          {/* Fresh sunlight meadow rays & glow */}
          <div
            className="absolute -top-28 right-1/4 w-[800px] h-[400px] rounded-full opacity-22"
            style={{ background: 'radial-gradient(circle, rgba(108,224,156,0.6) 0%, rgba(108,224,156,0.14) 44%, transparent 72%)' }}
          />
          <div
            className="hidden sm:block absolute top-1/4 -left-20 w-[440px] h-[440px] rounded-full opacity-15"
            style={{ background: 'radial-gradient(circle, rgba(157,245,191,0.55) 0%, transparent 70%)' }}
          />

          {/* Top-left hanging botanical vine */}
          <svg
            viewBox="0 0 320 220"
            className="absolute top-0 left-0 w-52 md:w-72 opacity-35 anim-sway-gentle"
          >
            <path d="M0,0 Q80,55 150,42 T260,78" stroke="#4DC47E" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="62" cy="36" rx="12" ry="6" transform="rotate(24 62 36)" fill="#6CE09C" />
            <ellipse cx="122" cy="48" rx="11" ry="5.5" transform="rotate(-15 122 48)" fill="#8AF0B4" />
            <ellipse cx="195" cy="56" rx="13" ry="6" transform="rotate(20 195 56)" fill="#4DC47E" />
            <circle cx="242" cy="74" r="4" fill="#FFFFFF" opacity="0.85" />
          </svg>

          {/* Rolling green meadow hills */}
          <svg
            viewBox="0 0 1440 420"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-[48%] opacity-60"
          >
            <path
              d="M0,220 Q360,120 720,210 T1440,180 L1440,420 L0,420 Z"
              fill="#1E4B33"
            />
            <path
              d="M0,280 Q400,200 840,290 T1440,250 L1440,420 L0,420 Z"
              fill="#143724"
            />
            <path
              d="M0,335 Q450,275 960,340 T1440,310 L1440,420 L0,420 Z"
              fill="#0D2618"
            />
          </svg>

          {/* Swaying grass tufts & tiny white flowers */}
          {[6, 20, 36, 54, 72, 88].map((left, idx) => (
            <svg
              key={left}
              viewBox="0 0 80 120"
              className={`absolute bottom-0 w-20 md:w-28 opacity-75 anim-flower-bob ${idx % 2 === 1 ? 'hidden sm:block' : ''}`}
              style={{
                left: `${left}%`,
                animationDelay: `${idx * -0.9}s`,
                animationDuration: `${4.8 + (idx % 3) * 0.8}s`,
              }}
            >
              <path d="M40,120 Q34,75 24,42" stroke="#42B875" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M40,120 Q45,70 55,34" stroke="#5CD18D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M40,120 Q40,80 39,55" stroke="#2F9A5E" strokeWidth="2" fill="none" strokeLinecap="round" />
              {/* Tiny white flower */}
              <g transform="translate(55,32)">
                <circle cx="0" cy="-5" r="3.4" fill="#FFFFFF" opacity="0.94" />
                <circle cx="5" cy="0" r="3.4" fill="#FFFFFF" opacity="0.94" />
                <circle cx="0" cy="5" r="3.4" fill="#FFFFFF" opacity="0.94" />
                <circle cx="-5" cy="0" r="3.4" fill="#FFFFFF" opacity="0.94" />
                <circle cx="0" cy="0" r="2.4" fill="#FDE047" />
              </g>
              <g transform="translate(24,42) scale(0.8)">
                <circle cx="0" cy="-5" r="3.4" fill="#FFFFFF" opacity="0.9" />
                <circle cx="5" cy="0" r="3.4" fill="#FFFFFF" opacity="0.9" />
                <circle cx="0" cy="5" r="3.4" fill="#FFFFFF" opacity="0.9" />
                <circle cx="-5" cy="0" r="3.4" fill="#FFFFFF" opacity="0.9" />
                <circle cx="0" cy="0" r="2.2" fill="#FACC15" />
              </g>
            </svg>
          ))}

          {/* Drifting White Flower Petals (Kelopak Bunga Putih) */}
          {[
            { left: 7, size: 'w-4 h-4', dur: 12.2, delay: -1.4 },
            { left: 19, size: 'w-5 h-5', dur: 14.5, delay: -4.8 },
            { left: 32, size: 'w-3.5 h-3.5', dur: 11.4, delay: -7.9 },
            { left: 46, size: 'w-5 h-5', dur: 15.2, delay: -2.9 },
            { left: 59, size: 'w-4 h-4', dur: 13.0, delay: -9.1 },
            { left: 71, size: 'w-5 h-5', dur: 14.0, delay: -5.6 },
            { left: 83, size: 'w-4 h-4', dur: 12.6, delay: -3.7 },
            { left: 94, size: 'w-3.5 h-3.5', dur: 11.9, delay: -6.5 },
          ].map((petal, idx) => (
            <svg
              key={petal.left}
              viewBox="0 0 24 24"
              className={`absolute top-0 ${petal.size} anim-petal-drift ${idx >= 4 ? 'hidden sm:block' : ''}`}
              style={{
                left: `${petal.left}%`,
                animationDelay: `${petal.delay}s`,
                animationDuration: `${petal.dur}s`,
              }}
            >
              <path
                d="M12 3 C17 5 20 11 16 17 C13 20 9 20 7 16 C4 11 7 5 12 3 Z"
                fill="#FFFFFF"
                opacity="0.86"
              />
              <circle cx="11.5" cy="14" r="1.6" fill="#FEF08A" opacity="0.7" />
            </svg>
          ))}
        </div>
      )}

      {theme === 'biru' && (
        <div className="absolute inset-0">
          {/* Coastal sun & sky radiance */}
          <div
            className="absolute -top-20 right-12 w-[560px] h-[360px] rounded-full opacity-25"
            style={{ background: 'radial-gradient(circle, rgba(110,231,255,0.65) 0%, rgba(110,231,255,0.16) 42%, transparent 70%)' }}
          />
          <div
            className="hidden sm:block absolute top-1/3 -left-24 w-[420px] h-[360px] rounded-full opacity-18"
            style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.55) 0%, transparent 70%)' }}
          />

          {/* Slowly drifting clouds */}
          <svg
            viewBox="0 0 1200 180"
            className="absolute top-8 left-0 w-full h-36 opacity-30 anim-cloud-drift"
          >
            <g fill="#E0F4FF">
              <ellipse cx="220" cy="70" rx="85" ry="28" />
              <ellipse cx="265" cy="58" rx="52" ry="26" />
              <ellipse cx="820" cy="95" rx="100" ry="30" />
              <ellipse cx="870" cy="80" rx="60" ry="28" />
            </g>
          </svg>

          {/* Swaying coconut palm tree silhouette on right */}
          <svg
            viewBox="0 0 280 380"
            className="absolute bottom-10 right-0 w-52 md:w-72 opacity-45 anim-palm-sway"
          >
            <path d="M210,380 Q192,240 165,115" stroke="#081C2E" strokeWidth="14" fill="none" strokeLinecap="round" />
            <path d="M165,115 Q110,95 65,130" stroke="#0B2D48" strokeWidth="6" fill="none" strokeLinecap="round" />
            <path d="M165,115 Q120,65 82,78" stroke="#0E3859" strokeWidth="5.5" fill="none" strokeLinecap="round" />
            <path d="M165,115 Q185,55 235,72" stroke="#0E3859" strokeWidth="5.5" fill="none" strokeLinecap="round" />
            <path d="M165,115 Q215,95 258,128" stroke="#0B2D48" strokeWidth="6" fill="none" strokeLinecap="round" />
          </svg>

          {/* Animated ocean waves & warm sandy beach shore */}
          <svg
            viewBox="0 0 1440 280"
            preserveAspectRatio="none"
            className="absolute bottom-14 left-0 w-[112%] h-44 opacity-50 anim-wave-slow"
          >
            <path
              d="M0,110 Q180,65 360,108 T720,105 T1080,112 T1440,100 L1440,280 L0,280 Z"
              fill="#1E96D8"
            />
          </svg>
          <svg
            viewBox="0 0 1440 240"
            preserveAspectRatio="none"
            className="absolute bottom-8 left-0 w-[112%] h-36 opacity-45 anim-wave-reverse"
          >
            <path
              d="M0,95 Q200,55 400,98 T800,92 T1200,102 T1440,88 L1440,240 L0,240 Z"
              fill="#56C8FA"
            />
          </svg>
          {/* Beach sand shore */}
          <svg
            viewBox="0 0 1440 140"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-24 opacity-50"
          >
            <path
              d="M0,58 Q380,18 760,55 T1440,40 L1440,140 L0,140 Z"
              fill="#D4B581"
            />
          </svg>

          {/* Rising Translucent Water Bubbles (Gelembung Air) */}
          {[
            { left: 8, size: 'w-5 h-5', dur: 12.5, delay: -2.0 },
            { left: 19, size: 'w-7 h-7', dur: 15.2, delay: -6.4 },
            { left: 31, size: 'w-4 h-4', dur: 11.2, delay: -9.1 },
            { left: 44, size: 'w-6 h-6', dur: 14.0, delay: -3.5 },
            { left: 57, size: 'w-5 h-5', dur: 13.0, delay: -7.8 },
            { left: 69, size: 'w-8 h-8', dur: 16.0, delay: -1.3 },
            { left: 81, size: 'w-4 h-4', dur: 11.8, delay: -5.2 },
            { left: 92, size: 'w-6 h-6', dur: 13.8, delay: -8.7 },
          ].map((b, idx) => (
            <svg
              key={b.left}
              viewBox="0 0 32 32"
              className={`absolute top-0 ${b.size} anim-bubble-rise ${idx >= 4 ? 'hidden sm:block' : ''}`}
              style={{
                left: `${b.left}%`,
                animationDelay: `${b.delay}s`,
                animationDuration: `${b.dur}s`,
              }}
            >
              <circle
                cx="16"
                cy="16"
                r="13"
                fill="rgba(165, 235, 255, 0.16)"
                stroke="rgba(195, 245, 255, 0.75)"
                strokeWidth="1.6"
              />
              <path
                d="M10,11 A7,7 0 0 1 18,7"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
                opacity="0.85"
              />
              <circle cx="21" cy="21" r="1.4" fill="#FFFFFF" opacity="0.7" />
            </svg>
          ))}
        </div>
      )}

      {theme === 'hitam-putih' && (
        <div className="absolute inset-0">
          {/* Monochrome arena stadium floodlights */}
          <div
            className="absolute -top-24 left-1/4 w-[620px] h-[360px] rounded-full opacity-20"
            style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.12) 45%, transparent 70%)' }}
          />
          <div
            className="hidden sm:block absolute top-12 right-1/6 w-[440px] h-[320px] rounded-full opacity-14"
            style={{ background: 'radial-gradient(circle, rgba(228,228,231,0.45) 0%, transparent 70%)' }}
          />

          {/* Subtle checkered finish flag silhouette in upper right */}
          <svg
            viewBox="0 0 240 200"
            className="absolute top-4 right-2 w-44 md:w-64 opacity-20 anim-sway-gentle"
          >
            <line x1="210" y1="185" x2="180" y2="22" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
            <g transform="translate(88,24) rotate(-8)">
              {[0, 1, 2, 3, 4].map((col) =>
                [0, 1, 2].map((row) => (
                  <rect
                    key={`${col}-${row}`}
                    x={col * 18}
                    y={row * 16}
                    width="18"
                    height="16"
                    fill={(col + row) % 2 === 0 ? '#FFFFFF' : '#18181B'}
                    opacity="0.9"
                  />
                ))
              )}
              <rect x="0" y="0" width="90" height="48" fill="none" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.7" />
            </g>
          </svg>

          {/* Stadium grandstand & racing gantry silhouettes along horizon */}
          <svg
            viewBox="0 0 1440 420"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-[54%] opacity-70"
          >
            {/* Distant stadium tier */}
            <path
              d="M0,190 L180,150 L460,150 L540,175 L900,175 L980,145 L1260,145 L1440,185 L1440,420 L0,420 Z"
              fill="#18181D"
            />
            {/* Asphalt perspective racing track */}
            <polygon points="560,185 880,185 1440,420 0,420" fill="#0B0B0E" />
            {/* Crisp white outer track borders */}
            <line x1="560" y1="185" x2="0" y2="420" stroke="#FFFFFF" strokeWidth="4" opacity="0.65" />
            <line x1="880" y1="185" x2="1440" y2="420" stroke="#FFFFFF" strokeWidth="4" opacity="0.65" />

            {/* Alternating black & white rumble kerbs on track shoulders */}
            <line
              x1="548"
              y1="190"
              x2="-20"
              y2="420"
              stroke="#FFFFFF"
              strokeWidth="9"
              strokeDasharray="24 22"
              opacity="0.45"
            />
            <line
              x1="892"
              y1="190"
              x2="1460"
              y2="420"
              stroke="#FFFFFF"
              strokeWidth="9"
              strokeDasharray="24 22"
              opacity="0.45"
            />

            {/* Dashed white center lane divider */}
            <line
              x1="720"
              y1="190"
              x2="720"
              y2="420"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeDasharray="22 20"
              opacity="0.6"
            />

            {/* Foreground checkered starting / finish line across circuit */}
            <g opacity="0.35">
              {Array.from({ length: 18 }).map((_, idx) => (
                <rect
                  key={idx}
                  x={120 + idx * 66}
                  y="366"
                  width="33"
                  height="12"
                  fill={idx % 2 === 0 ? '#FFFFFF' : '#27272A'}
                />
              ))}
              {Array.from({ length: 18 }).map((_, idx) => (
                <rect
                  key={`b-${idx}`}
                  x={120 + idx * 66}
                  y="378"
                  width="33"
                  height="12"
                  fill={idx % 2 === 0 ? '#27272A' : '#FFFFFF'}
                />
              ))}
            </g>
          </svg>

          {/* Sleek horizontal monochrome speed streaks */}
          {[
            { top: '18%', width: 'w-32', dur: 3.1, delay: -0.4, opacity: 'opacity-25' },
            { top: '31%', width: 'w-48', dur: 4.0, delay: -2.1, opacity: 'opacity-20' },
            { top: '44%', width: 'w-24', dur: 2.8, delay: -1.3, opacity: 'opacity-30' },
            { top: '62%', width: 'w-56', dur: 3.6, delay: -2.8, opacity: 'opacity-20' },
            { top: '76%', width: 'w-36', dur: 3.3, delay: -0.9, opacity: 'opacity-25' },
          ].map((streak, i) => (
            <div
              key={i}
              className={`absolute left-0 h-[1.5px] ${streak.width} bg-gradient-to-r from-transparent via-white to-transparent ${streak.opacity} anim-speed-streak ${i >= 3 ? 'hidden sm:block' : ''}`}
              style={{
                top: streak.top,
                animationDuration: `${streak.dur}s`,
                animationDelay: `${streak.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      {theme === 'merah-hitam' && (
        <div className="absolute inset-0">
          {/* Dark blood crimson moonlight & mist */}
          <div
            className="absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full opacity-28"
            style={{ background: 'radial-gradient(circle, rgba(220,38,38,0.65) 0%, rgba(127,29,29,0.28) 45%, transparent 72%)' }}
          />
          <div
            className="hidden sm:block absolute top-14 right-[10%] w-28 h-28 rounded-full opacity-35"
            style={{ background: 'radial-gradient(circle, #FCA5A5 0%, #DC2626 55%, #450A0A 95%, transparent 100%)' }}
          />

          {/* Subtle Gothic Skull Silhouette Crest in upper-right distance */}
          <svg
            viewBox="0 0 120 130"
            className="absolute top-12 right-6 w-28 md:w-36 opacity-[0.14] anim-sway-gentle"
          >
            <path
              d="M60,12 C34,12 18,30 18,54 C18,68 25,79 34,86 L36,104 C36,108 39,111 43,111 L77,111 C81,111 84,108 84,104 L86,86 C95,79 102,68 102,54 C102,30 86,12 60,12 Z"
              fill="#EF4444"
            />
            <ellipse cx="43" cy="58" rx="9.5" ry="11" fill="#090103" />
            <ellipse cx="77" cy="58" rx="9.5" ry="11" fill="#090103" />
            <path d="M60,67 L54,80 L66,80 Z" fill="#090103" />
            <rect x="46" y="92" width="5" height="14" rx="2" fill="#090103" />
            <rect x="57.5" y="92" width="5" height="14" rx="2" fill="#090103" />
            <rect x="69" y="92" width="5" height="14" rx="2" fill="#090103" />
          </svg>

          {/* Drifting Ghost Silhouettes across the dark blood night */}
          {[
            { top: '20%', left: '8%', size: 'w-14 h-16', dur: 7.2, delay: -1.1 },
            { top: '34%', left: '78%', size: 'w-16 h-18', dur: 8.6, delay: -3.8 },
            { top: '58%', left: '16%', size: 'w-12 h-14', dur: 6.9, delay: -5.2 },
          ].map((g, i) => (
            <svg
              key={i}
              viewBox="0 0 64 76"
              className={`absolute ${g.size} anim-ghost-float`}
              style={{
                top: g.top,
                left: g.left,
                animationDuration: `${g.dur}s`,
                animationDelay: `${g.delay}s`,
              }}
            >
              <path
                d="M32,6 C17,6 10,18 10,33 L10,66 L19,59 L27,67 L32,60 L38,67 L46,59 L54,66 L54,33 C54,18 47,6 32,6 Z"
                fill="#FEE2E2"
                opacity="0.65"
              />
              <circle cx="24" cy="30" r="3.6" fill="#450A0A" />
              <circle cx="40" cy="30" r="3.6" fill="#450A0A" />
              <ellipse cx="32" cy="40" rx="3" ry="4" fill="#7F1D1D" opacity="0.85" />
            </svg>
          ))}

          {/* Obsidian jagged silhouettes + crimson rim along bottom */}
          <svg
            viewBox="0 0 1440 360"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-[44%] opacity-75"
          >
            <path
              d="M0,220 L160,155 L290,235 L470,135 L640,215 L830,145 L1030,225 L1220,140 L1440,205 L1440,360 L0,360 Z"
              fill="#220509"
            />
            <path
              d="M0,275 L220,210 L420,285 L680,205 L940,280 L1180,210 L1440,270 L1440,360 L0,360 Z"
              fill="#120205"
            />
            <path
              d="M0,315 Q380,285 720,318 T1440,305 L1440,360 L0,360 Z"
              fill="#070102"
            />
          </svg>

          {/* Rising Dark-Blood Crimson Embers */}
          {[
            { left: 9, size: 'w-2.5 h-2.5', dur: 10.4, delay: -1.5 },
            { left: 21, size: 'w-3 h-3', dur: 12.1, delay: -4.2 },
            { left: 34, size: 'w-2 h-2', dur: 9.6, delay: -7.1 },
            { left: 49, size: 'w-3.5 h-3.5', dur: 13.0, delay: -2.8 },
            { left: 63, size: 'w-2.5 h-2.5', dur: 11.2, delay: -6.0 },
            { left: 76, size: 'w-3 h-3', dur: 10.8, delay: -8.3 },
            { left: 89, size: 'w-2 h-2', dur: 12.4, delay: -3.5 },
          ].map((ember, idx) => (
            <div
              key={ember.left}
              className={`absolute top-0 ${ember.size} rounded-full anim-ember-rise ${idx >= 4 ? 'hidden sm:block' : ''}`}
              style={{
                left: `${ember.left}%`,
                background: 'radial-gradient(circle, #FCA5A5 0%, #DC2626 60%, transparent 100%)',
                animationDuration: `${ember.dur}s`,
                animationDelay: `${ember.delay}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
});
