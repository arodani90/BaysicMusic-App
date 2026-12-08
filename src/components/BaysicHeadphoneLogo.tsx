import React, { useId } from 'react';

interface Props {
  className?: string;
  animated?: boolean;
}

/**
 * Sleek studio-grade Headphone emblem blending all 5 Baysic Music theme hues:
 * Coklat (#E09356), Hijau (#42D483), Biru (#38BDF8), Hitam Putih (#F4F4F5), Merah Hitam (#EF4444).
 */
export const BaysicHeadphoneLogo: React.FC<Props> = ({ className = 'w-12 h-12', animated = false }) => {
  const uid = useId().replace(/:/g, '');
  const arcGrad = `baysic-arc-${uid}`;
  const waveGrad = `baysic-wave-${uid}`;
  const cupLeftGrad = `baysic-cl-${uid}`;
  const cupRightGrad = `baysic-cr-${uid}`;

  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={arcGrad} x1="10" y1="12" x2="54" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E09356" />
          <stop offset="25%" stopColor="#42D483" />
          <stop offset="52%" stopColor="#38BDF8" />
          <stop offset="76%" stopColor="#F4F4F5" />
          <stop offset="100%" stopColor="#EF4444" />
        </linearGradient>

        <linearGradient id={waveGrad} x1="21" y1="36" x2="43" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5B782" />
          <stop offset="35%" stopColor="#6EE7A8" />
          <stop offset="68%" stopColor="#7DD7FF" />
          <stop offset="100%" stopColor="#FCA5A5" />
        </linearGradient>

        <linearGradient id={cupLeftGrad} x1="10" y1="28" x2="21" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E89B5E" />
          <stop offset="55%" stopColor="#2FA866" />
          <stop offset="100%" stopColor="#14532D" />
        </linearGradient>

        <linearGradient id={cupRightGrad} x1="43" y1="28" x2="54" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#450A0A" />
        </linearGradient>
      </defs>

      {/* Delicate rotating ambient orbital ring when animated on loading screen */}
      {animated && (
        <circle
          cx="32"
          cy="32"
          r="29"
          stroke={`url(#${arcGrad})`}
          strokeWidth="1.4"
          strokeDasharray="14 8"
          strokeLinecap="round"
          opacity="0.75"
          className="anim-wheel-spin"
          style={{ transformOrigin: '32px 32px', animationDuration: '10s' }}
        />
      )}

      <g className={animated ? 'anim-logo-float' : undefined}>
        {/* Sculpted Tapered Over-Ear Headband (Crescent Profile) */}
        <path
          d="M12.5 34.5C12.5 21.8 21.2 11.5 32 11.5C42.8 11.5 51.5 21.8 51.5 34.5"
          stroke={`url(#${arcGrad})`}
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        {/* Inner Cushion Arch & Specular Shine */}
        <path
          d="M16.5 31C17.2 21.2 23.8 14.5 32 14.5C40.2 14.5 46.8 21.2 47.5 31"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        <path
          d="M23 13.8C26 12.6 29 12.1 32 12.1C35 12.1 38 12.6 41 13.8"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Metallic Yoke Connectors */}
        <path d="M12.5 32V36" stroke="#F4F4F5" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M51.5 32V36" stroke="#F4F4F5" strokeWidth="2.4" strokeLinecap="round" />

        {/* Left Ergonomic Studio Earcup (angled subtly) */}
        <g transform="rotate(-7 15.5 39.5)">
          <rect
            x="10"
            y="30"
            width="10.5"
            height="19.5"
            rx="5.25"
            fill={`url(#${cupLeftGrad})`}
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="1.5"
          />
          {/* Inner plush cushion rim */}
          <rect x="17.5" y="32.5" width="3.5" height="14.5" rx="1.75" fill="#18181B" opacity="0.72" />
          {/* Gloss highlight on shell */}
          <path d="M13 34.5V43.5" stroke="rgba(255,255,255,0.5)" strokeWidth="1.3" strokeLinecap="round" />
        </g>

        {/* Right Ergonomic Studio Earcup (angled subtly) */}
        <g transform="rotate(7 48.5 39.5)">
          <rect
            x="43.5"
            y="30"
            width="10.5"
            height="19.5"
            rx="5.25"
            fill={`url(#${cupRightGrad})`}
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="1.5"
          />
          {/* Inner plush cushion rim */}
          <rect x="43" y="32.5" width="3.5" height="14.5" rx="1.75" fill="#18181B" opacity="0.72" />
          {/* Gloss highlight on shell */}
          <path d="M51 34.5V43.5" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" strokeLinecap="round" />
        </g>

        {/* Flowing Smooth Audio Soundwave Ribbon in Center */}
        <path
          d="M23.5 39.5C25.2 39.5 26.2 33 28 33C29.8 33 30.2 44.5 32 44.5C33.8 44.5 34.4 30.5 36.2 30.5C38 30.5 38.8 39.5 40.5 39.5"
          stroke={`url(#${waveGrad})`}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={animated ? 'anim-wave-pulse' : undefined}
        />
      </g>
    </svg>
  );
};
