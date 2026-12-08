import React from 'react';
import { ThemeId } from '../types/music';

interface Props {
  theme: ThemeId;
  hasPlayerBar: boolean;
}

export const ThemePlayfulCritter: React.FC<Props> = React.memo(({ theme, hasPlayerBar }) => {
  return (
    <div
      aria-hidden="true"
      style={{ contain: 'layout style' }}
      className={`fixed left-0 right-0 z-[45] pointer-events-none select-none overflow-visible transition-all ${
        hasPlayerBar ? 'bottom-[73px] sm:bottom-[78px]' : 'bottom-1'
      }`}
    >
      <div className="anim-critter-walk inline-block">
        {theme === 'coklat' && (
          <svg viewBox="0 0 110 70" className="w-20 h-13 sm:w-24 sm:h-15 anim-critter-bob">
            {/* Bushy Fox Tail */}
            <g className="anim-tail-wag" style={{ transformOrigin: '28px 38px' }}>
              <path d="M28,38 C14,34 4,24 8,16 C15,14 25,22 31,34 Z" fill="#E66E24" />
              <path d="M8,16 C12,15 16,18 17,22 C13,23 9,20 8,16 Z" fill="#FFF4E6" />
            </g>
            {/* Back legs */}
            <rect x="33" y="42" width="5" height="18" rx="2.5" fill="#A64815" className="anim-leg-b" style={{ transformOrigin: '35px 42px' }} />
            <rect x="64" y="42" width="5" height="18" rx="2.5" fill="#A64815" className="anim-leg-a" style={{ transformOrigin: '66px 42px' }} />
            {/* Body */}
            <ellipse cx="52" cy="39" rx="22" ry="11" fill="#EE7E33" />
            {/* Cream chest */}
            <ellipse cx="69" cy="40" rx="7" ry="6.5" fill="#FFF5E6" />
            {/* Front legs */}
            <rect x="38" y="43" width="5.5" height="18" rx="2.5" fill="#E66E24" className="anim-leg-a" style={{ transformOrigin: '40px 43px' }} />
            <rect x="69" y="43" width="5.5" height="18" rx="2.5" fill="#E66E24" className="anim-leg-b" style={{ transformOrigin: '71px 43px' }} />
            {/* Fox Head & Ears */}
            <path d="M67,24 L72,11 L78,22 Z" fill="#E66E24" />
            <path d="M77,23 L83,10 L87,23 Z" fill="#C9591A" />
            <path d="M65,26 C65,19 84,18 90,28 C93,31 98,32 98,34 C95,38 82,39 71,36 Z" fill="#EE7E33" />
            <path d="M74,32 C82,31 91,32 97,34 C93,38 81,39 72,36 Z" fill="#FFF5E6" />
            {/* Nose & Eye */}
            <circle cx="97" cy="33.5" r="2.2" fill="#2A150B" />
            <circle cx="83" cy="27.5" r="1.8" fill="#2A150B" />
          </svg>
        )}

        {theme === 'hijau' && (
          <svg viewBox="0 0 110 72" className="w-20 h-13 sm:w-24 sm:h-15 anim-critter-bob">
            {/* Happy wagging white tail */}
            <path
              d="M28,36 Q16,22 22,15"
              stroke="#FFFFFF"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
              className="anim-tail-wag"
              style={{ transformOrigin: '28px 36px' }}
            />
            {/* Back legs */}
            <rect x="33" y="42" width="5.5" height="17" rx="2.75" fill="#DCEEE3" className="anim-leg-b" style={{ transformOrigin: '35px 42px' }} />
            <rect x="65" y="42" width="5.5" height="17" rx="2.75" fill="#DCEEE3" className="anim-leg-a" style={{ transformOrigin: '67px 42px' }} />
            {/* White fluffy body */}
            <ellipse cx="52" cy="38" rx="22" ry="12" fill="#FFFFFF" />
            {/* Collar */}
            <path d="M66,29 Q72,36 69,44" stroke="#2FA866" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            {/* Front legs */}
            <rect x="39" y="43" width="6" height="17" rx="3" fill="#FFFFFF" className="anim-leg-a" style={{ transformOrigin: '42px 43px' }} />
            <rect x="70" y="43" width="6" height="17" rx="3" fill="#FFFFFF" className="anim-leg-b" style={{ transformOrigin: '73px 43px' }} />
            {/* Dog Head & Snout */}
            <circle cx="77" cy="26" r="11" fill="#FFFFFF" />
            <ellipse cx="89" cy="29" rx="7" ry="5" fill="#FFFFFF" />
            {/* Floppy Ear */}
            <ellipse cx="72" cy="26" rx="4.2" ry="8" transform="rotate(14 72 26)" fill="#E2ECE6" />
            {/* Nose & Eye */}
            <circle cx="95" cy="27.5" r="2.2" fill="#1E293B" />
            <circle cx="81" cy="23.5" r="1.8" fill="#1E293B" />
          </svg>
        )}

        {theme === 'biru' && (
          <svg viewBox="0 0 115 68" className="w-20 h-12 sm:w-24 sm:h-14 anim-turtle-glide">
            {/* Back flipper */}
            <ellipse cx="26" cy="43" rx="9" ry="4.5" transform="rotate(-18 26 43)" fill="#58C4A0" className="anim-leg-b" style={{ transformOrigin: '30px 41px' }} />
            {/* Underbelly */}
            <ellipse cx="52" cy="40" rx="23" ry="6.5" fill="#EAD4A5" />
            {/* Sea Turtle Shell */}
            <path d="M26,38 C28,18 75,17 77,38 Z" fill="#2A9675" />
            <path d="M35,34 Q52,22 68,34" stroke="#85F0CC" strokeWidth="2.2" fill="none" opacity="0.75" />
            <circle cx="52" cy="28" r="4.5" fill="#1D6D54" opacity="0.65" />
            {/* Turtle Head */}
            <path d="M74,34 C82,28 93,27 97,33 C98,37 91,41 80,40 Z" fill="#72DCB7" />
            <circle cx="91" cy="32.5" r="1.8" fill="#0B2433" />
            {/* Front Flipper */}
            <path d="M62,39 C70,46 74,56 64,59 C58,57 54,48 56,40 Z" fill="#72DCB7" className="anim-leg-a" style={{ transformOrigin: '60px 40px' }} />
          </svg>
        )}

        {theme === 'hitam-putih' && (
          <svg viewBox="0 0 130 62" className="w-24 h-12 sm:w-28 sm:h-13 anim-race-car">
            {/* Speed wind lines trailing rear spoiler */}
            <line x1="2" y1="26" x2="18" y2="26" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
            <line x1="6" y1="33" x2="21" y2="33" stroke="#D4D4D8" strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
            {/* Rear Aero Spoiler Wing */}
            <path d="M18,22 L28,22 L31,34 L22,34 Z" fill="#18181B" stroke="#FFFFFF" strokeWidth="1.6" />
            <rect x="14" y="19" width="16" height="4.5" rx="1.5" fill="#FFFFFF" />
            {/* Sleek Black-and-White F1 Chassis */}
            <path
              d="M24,36 L38,28 L64,27 L82,31 L114,37 L116,42 L22,42 Z"
              fill="#FFFFFF"
              stroke="#18181B"
              strokeWidth="1.5"
            />
            {/* Side Carbon Stripe */}
            <path d="M36,36 L88,36 L102,40 L30,40 Z" fill="#18181B" />
            {/* Cockpit & Driver Helmet */}
            <path d="M56,28 C60,21 71,21 74,28 Z" fill="#18181B" />
            <circle cx="65" cy="23.5" r="4.5" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.2" />
            <path d="M66,22.2 L70,22.8 L69.5,24.8 L65.5,24.2 Z" fill="#18181B" />
            {/* Front Splitter Wing */}
            <rect x="108" y="38" width="14" height="4" rx="1.5" fill="#FFFFFF" stroke="#18181B" strokeWidth="1" />
            {/* Rear Wheel with spinning monochrome spokes */}
            <g className="anim-wheel-spin" style={{ transformOrigin: '36px 43px' }}>
              <circle cx="36" cy="43" r="9.5" fill="#09090B" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="36" cy="43" r="4.5" fill="#27272A" stroke="#E4E4E7" strokeWidth="1.2" />
              <line x1="36" y1="36" x2="36" y2="50" stroke="#FFFFFF" strokeWidth="1.2" />
              <line x1="29" y1="43" x2="43" y2="43" stroke="#FFFFFF" strokeWidth="1.2" />
            </g>
            {/* Front Wheel with spinning monochrome spokes */}
            <g className="anim-wheel-spin" style={{ transformOrigin: '94px 43px' }}>
              <circle cx="94" cy="43" r="9" fill="#09090B" stroke="#FFFFFF" strokeWidth="2" />
              <circle cx="94" cy="43" r="4.2" fill="#27272A" stroke="#E4E4E7" strokeWidth="1.2" />
              <line x1="94" y1="36.5" x2="94" y2="49.5" stroke="#FFFFFF" strokeWidth="1.2" />
              <line x1="87.5" y1="43" x2="100.5" y2="43" stroke="#FFFFFF" strokeWidth="1.2" />
            </g>
          </svg>
        )}

        {theme === 'merah-hitam' && (
          <svg viewBox="0 0 118 72" className="w-22 h-13 sm:w-25 sm:h-15 anim-phantom-glide">
            {/* Crimson mist aura trailing behind Ghost */}
            <ellipse cx="26" cy="52" rx="16" ry="5" fill="#DC2626" opacity="0.32" />
            {/* Cute Mini Floating Skull Companion */}
            <g transform="translate(8, 22)">
              <path
                d="M14,2 C7,2 3,7 3,13 C3,17 5,20 8,22 L8,26 C8,27.5 9,28.5 10.5,28.5 L17.5,28.5 C19,28.5 20,27.5 20,26 L20,22 C23,20 25,17 25,13 C25,7 21,2 14,2 Z"
                fill="#FEE2E2"
                stroke="#991B1B"
                strokeWidth="1.4"
              />
              <circle cx="9.5" cy="13.5" r="2.6" fill="#450A0A" />
              <circle cx="18.5" cy="13.5" r="2.6" fill="#450A0A" />
              <circle cx="9.5" cy="13.5" r="0.9" fill="#EF4444" />
              <circle cx="18.5" cy="13.5" r="0.9" fill="#EF4444" />
              <path d="M14,16 L12.5,19.5 L15.5,19.5 Z" fill="#450A0A" />
              <line x1="11.5" y1="24" x2="11.5" y2="28" stroke="#450A0A" strokeWidth="1.3" />
              <line x1="14" y1="24" x2="14" y2="28" stroke="#450A0A" strokeWidth="1.3" />
              <line x1="16.5" y1="24" x2="16.5" y2="28" stroke="#450A0A" strokeWidth="1.3" />
            </g>
            {/* Spooky-Cute Dark Blood Ghost Character */}
            <path
              d="M68,10 C51,10 42,22 42,37 L42,60 L49,54 L56,61 L63,54 L70,61 L77,54 L84,61 L91,54 L94,58 L94,37 C94,22 85,10 68,10 Z"
              fill="#FFF5F5"
              stroke="#B91C1C"
              strokeWidth="2"
            />
            {/* Crimson Hood / Horns Scarf */}
            <path d="M46,24 Q68,14 90,24 Q68,20 46,24 Z" fill="#DC2626" opacity="0.85" />
            {/* Glowing Dark Blood Eyes */}
            <circle cx="60" cy="34" r="3.6" fill="#1F0407" />
            <circle cx="77" cy="34" r="3.6" fill="#1F0407" />
            <circle cx="61" cy="33" r="1.2" fill="#EF4444" />
            <circle cx="78" cy="33" r="1.2" fill="#EF4444" />
            {/* Playful Ghost Blush & Smile */}
            <ellipse cx="53" cy="39" rx="3" ry="1.6" fill="#FCA5A5" opacity="0.7" />
            <ellipse cx="84" cy="39" rx="3" ry="1.6" fill="#FCA5A5" opacity="0.7" />
            <ellipse cx="68.5" cy="43" rx="3" ry="3.8" fill="#7F1D1D" />
          </svg>
        )}
      </div>
    </div>
  );
});
