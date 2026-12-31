interface CoinIconProps {
  className?: string;
}

export function CoinIcon({ className = 'h-6 w-6' }: CoinIconProps) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="vr-coin-outer" x1="5" y1="3" x2="35" y2="37" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFF6B8" />
          <stop offset="0.45" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#C2640A" />
        </linearGradient>
        <linearGradient id="vr-coin-inner" x1="10" y1="8" x2="30" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF9C3" />
          <stop offset="0.55" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="18" fill="url(#vr-coin-outer)" />
      <circle cx="20" cy="20" r="14" fill="url(#vr-coin-inner)" />
      <circle cx="20" cy="20" r="13.5" stroke="#FEF08A" strokeWidth="1.2" strokeOpacity="0.85" />
      <path
        d="M12.5 13C14.8 9.8 18.8 8.6 22.8 9.2"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      <path
        d="M20 11.5v17M23.6 15.8c0-1.6-1.5-2.6-3.6-2.6-2 0-3.5 1-3.5 2.4 0 1.6 1.3 2.3 3.5 2.8 2.2.5 3.8 1.2 3.8 3 0 1.7-1.6 2.9-3.9 2.9-2.2 0-3.7-1.1-4-2.8"
        stroke="#8C4106"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Large glossy coin matching the Withdraw hero screenshot */
export function HeroGoldCoinSvg({ className = 'h-24 w-24' }: CoinIconProps) {
  return (
    <svg viewBox="0 0 112 112" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="vr-hc-rim" x1="16" y1="12" x2="96" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFF7BE" />
          <stop offset="0.35" stopColor="#FCD34D" />
          <stop offset="0.78" stopColor="#E59819" />
          <stop offset="1" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="vr-hc-face" x1="24" y1="20" x2="88" y2="92" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF08A" />
          <stop offset="0.5" stopColor="#F5B324" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
        <filter id="vr-hc-shadow" x="0" y="0" width="112" height="112" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#78350F" floodOpacity="0.32" />
        </filter>
      </defs>
      <g filter="url(#vr-hc-shadow)">
        <circle cx="56" cy="54" r="44" fill="url(#vr-hc-rim)" />
        <circle cx="56" cy="54" r="35" fill="url(#vr-hc-face)" stroke="#FEF9C3" strokeWidth="2" />
        <circle cx="56" cy="54" r="31" stroke="#B45309" strokeWidth="1.2" strokeOpacity="0.35" />
        {/* Glossy arc */}
        <path
          d="M28 40C35 25 51 19 67 22"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
        {/* Tilted $ emblem */}
        <g transform="rotate(-12 56 54)">
          <path
            d="M56 32v44M66 43.5c0-4.4-4.2-7-10-7-5.6 0-9.6 2.8-9.6 6.6 0 4.2 3.5 6.2 9.6 7.5 6.1 1.4 10.6 3.5 10.6 8.3 0 4.6-4.4 7.9-10.6 7.9-6 0-10.2-3-10.9-7.6"
            stroke="#92400E"
            strokeWidth="6.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M56 31v44M66 42.5c0-4.4-4.2-7-10-7-5.6 0-9.6 2.8-9.6 6.6 0 4.2 3.5 6.2 9.6 7.5 6.1 1.4 10.6 3.5 10.6 8.3 0 4.6-4.4 7.9-10.6 7.9-6 0-10.2-3-10.9-7.6"
            stroke="#B45309"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        {/* Sparkles */}
        <path d="M88 26l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="#FFFFFF" />
        <path d="M24 72l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4 1.4-3.4z" fill="#FEF9C3" />
      </g>
    </svg>
  );
}

/** 4 glossy illustrated shortcut icons for the floating Earn card (cloning Screenshot 2) */
export function ShortcutVideoSvg({ className = 'h-11 w-11' }: CoinIconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="vr-sv-a" x1="8" y1="6" x2="48" y2="50" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF8FB1" />
          <stop offset="1" stopColor="#EC256B" />
        </linearGradient>
      </defs>
      <circle cx="28" cy="27" r="20" fill="url(#vr-sv-a)" />
      <circle cx="28" cy="27" r="14.5" fill="#FFF0F5" />
      <path
        d="M24.5 19.8L36.5 27L24.5 34.2V19.8Z"
        fill="#EC256B"
        stroke="#EC256B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="17" cy="14" r="3" fill="#FEF08A" />
      <circle cx="43" cy="17" r="2.2" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}

export function ShortcutInviteSvg({ className = 'h-11 w-11' }: CoinIconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="vr-si-a" x1="10" y1="14" x2="46" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF8D7A" />
          <stop offset="1" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      <rect x="9" y="18" width="38" height="26" rx="6" fill="url(#vr-si-a)" />
      <path d="M11 21L28 33L45 21" stroke="#FFF1F2" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="28" cy="30" r="6.5" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1.5" />
      <path d="M28 26.8v6.4" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
      {/* Confetti sparkles */}
      <path d="M16 11l1.5 3.5 3.5 1.5-3.5 1.5L16 21l-1.5-3.5L11 16l3.5-1.5L16 11z" fill="#FBBF24" />
      <circle cx="42" cy="12" r="3" fill="#FB7185" />
    </svg>
  );
}

export function ShortcutOfferwallSvg({ className = 'h-11 w-11' }: CoinIconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="vr-so-a" x1="10" y1="8" x2="46" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C4B5FD" />
          <stop offset="0.55" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#5B21B6" />
        </linearGradient>
      </defs>
      <ellipse cx="28" cy="38" rx="18" ry="8" fill="#6D28D9" />
      <ellipse cx="28" cy="33" rx="18" ry="8" fill="url(#vr-so-a)" />
      <ellipse cx="28" cy="27" rx="14" ry="7" fill="#DDD6FE" />
      <circle cx="28" cy="22" r="11" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="2" />
      <text x="28" y="26.5" textAnchor="middle" fill="#92400E" fontSize="13" fontWeight="900" fontFamily="JetBrains Mono, monospace">$</text>
      <path d="M44 13l1.4 3.2 3.2 1.4-3.2 1.4-1.4 3.2-1.4-3.2-3.2-1.4 3.2-1.4 1.4-3.2z" fill="#FDE047" />
    </svg>
  );
}

export function ShortcutBonusPiggySvg({ className = 'h-11 w-11' }: CoinIconProps) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="vr-sb-a" x1="10" y1="8" x2="46" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF08A" />
          <stop offset="0.5" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <ellipse cx="28" cy="28" rx="22" ry="18" fill="#FDE68A" fillOpacity="0.45" />
      <circle cx="28" cy="29" r="16" fill="url(#vr-sb-a)" stroke="#FFFFFF" strokeWidth="2" />
      <path d="M17 19L15 11L23 15Z" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M39 19L41 11L33 15Z" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.4" strokeLinejoin="round" />
      <ellipse cx="28" cy="24" rx="7" ry="4.5" fill="#FFFBEB" fillOpacity="0.92" />
      <rect x="25" y="22.4" width="1.8" height="3.2" rx="0.9" fill="#D97706" />
      <rect x="29.2" y="22.4" width="1.8" height="3.2" rx="0.9" fill="#D97706" />
      <rect x="19" y="31" width="18" height="10" rx="5" fill="#FFFFFF" />
      <text x="28" y="39" textAnchor="middle" fill="#E11D48" fontSize="9.5" fontWeight="900" fontFamily="JetBrains Mono, monospace">$</text>
    </svg>
  );
}

interface RedEnvelopeSvgProps {
  state: 'locked' | 'ready' | 'claimed';
  isGrand?: boolean;
  className?: string;
}

/** Red bonus envelopes matching Screenshot 2's 5-item "Time Bonus" row */
export function TreasureChestSvg({ state, isGrand = false, className = 'h-12 w-12' }: RedEnvelopeSvgProps) {
  const isReady = state === 'ready';
  const isClaimed = state === 'claimed';

  const bodyStart = isClaimed ? '#CBD5E1' : isReady ? '#FF5E7E' : '#F48A9D';
  const bodyEnd = isClaimed ? '#94A3B8' : isReady ? '#E11D48' : '#E36B82';
  const flapFill = isClaimed ? '#E2E8F0' : isReady ? '#FF879C' : '#F9A8B8';

  return (
    <svg viewBox="0 0 64 60" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`vr-env-${state}-${isGrand ? 'g' : 's'}`} x1="12" y1="8" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop stopColor={bodyStart} />
          <stop offset="1" stopColor={bodyEnd} />
        </linearGradient>
      </defs>

      {isReady && (
        <ellipse cx="32" cy="31" rx="28" ry="24" fill="#FDE047" fillOpacity="0.38" />
      )}

      {isGrand && !isClaimed && (
        /* Extra back envelope for the 45-min grand prize (cloning Screenshot 2) */
        <g transform="translate(8, 2) rotate(12 34 30)">
          <rect x="18" y="8" width="32" height="44" rx="6" fill="#F59E0B" />
          <path d="M18 20C27 25 41 25 50 20V8H18V20Z" fill="#FDE047" />
        </g>
      )}

      {/* Main red/pink packet */}
      <g transform={isGrand ? 'translate(-4, 0) rotate(-6 30 30)' : undefined}>
        <rect
          x="13"
          y="7"
          width="38"
          height="47"
          rx="7"
          fill={`url(#vr-env-${state}-${isGrand ? 'g' : 's'})`}
        />
        {/* Curved top flap */}
        <path
          d="M13 14C13 10.13 16.13 7 20 7H44C47.87 7 51 10.13 51 14V23C43 29 21 29 13 23V14Z"
          fill={flapFill}
        />
        <path
          d="M13 23C21 29 43 29 51 23"
          stroke={isClaimed ? '#CBD5E1' : '#FEF08A'}
          strokeWidth="1.6"
          strokeOpacity="0.7"
        />

        {/* Center gold coin seal or checkmark */}
        {isClaimed ? (
          <>
            <circle cx="32" cy="33" r="9.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
            <path d="M27.8 33l3 3 5.5-5.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : (
          <>
            <circle cx="32" cy="33" r="10" fill={isReady ? '#FDE047' : '#FFF1D6'} stroke={isReady ? '#F59E0B' : '#F4C983'} strokeWidth="2" />
            <path
              d="M32 27.6v10.8M34.6 30.2c0-1.1-1.1-1.8-2.6-1.8-1.4 0-2.5.7-2.5 1.7 0 1.1 1 1.6 2.5 2 1.6.4 2.7.9 2.7 2.1 0 1.2-1.2 2-2.8 2-1.5 0-2.6-.8-2.8-2"
              stroke={isReady ? '#B45309' : '#C98A42'}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Sparkle star when unlocked */}
        {isReady && (
          <path d="M51 6l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3L51 6z" fill="#FEF08A" />
        )}
      </g>
    </svg>
  );
}

interface PiggyBankSvgProps {
  className?: string;
  label?: string;
}

/** Front-facing translucent violet & glossy gold piggy bank overflowing with coins (cloning Screenshot 1) */
export function PiggyBankSvg({ className = 'h-48 w-64', label = '$ 1' }: PiggyBankSvgProps) {
  const formattedLabel = label.startsWith('$') && !label.includes(' ') ? `$ ${label.slice(1)}` : label;

  return (
    <svg viewBox="0 0 260 210" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="vr-p1-aura" cx="50%" cy="46%" r="48%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="48%" stopColor="#A5B4FC" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="vr-p1-glass" cx="50%" cy="38%" r="54%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="28%" stopColor="#C4B5FD" stopOpacity="0.72" />
          <stop offset="68%" stopColor="#6366F1" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0.92" />
        </radialGradient>
        <linearGradient id="vr-p1-gold" x1="40" y1="20" x2="220" y2="190" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFBEB" />
          <stop offset="0.35" stopColor="#FDE047" />
          <stop offset="0.75" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="vr-p1-snout" x1="94" y1="30" x2="166" y2="74" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C4B5FD" />
          <stop offset="0.55" stopColor="#818CF8" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
        <clipPath id="vr-p1-body-clip">
          <ellipse cx="130" cy="112" rx="78" ry="82" />
        </clipPath>
      </defs>

      {/* Radiant glow halo behind piggy bank */}
      <ellipse cx="130" cy="108" rx="122" ry="96" fill="url(#vr-p1-aura)" />

      {/* Glossy Golden Ears */}
      <path
        d="M66 56C56 32 62 12 80 18C92 22 98 34 100 46L66 56Z"
        fill="url(#vr-p1-gold)"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M194 56C204 32 198 12 180 18C168 22 162 34 160 46L194 56Z"
        fill="url(#vr-p1-gold)"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M72 47C68 33 71 23 80 26C86 28 89 36 90 42Z" fill="#F59E0B" fillOpacity="0.55" />
      <path d="M188 47C192 33 189 23 180 26C174 28 171 36 170 42Z" fill="#F59E0B" fillOpacity="0.55" />

      {/* Back glossy gold rim arms / cheeks */}
      <path
        d="M52 104C42 122 46 154 68 170C76 176 80 162 72 146C65 131 64 114 68 100"
        fill="url(#vr-p1-gold)"
        stroke="#FFFFFF"
        strokeWidth="2"
      />
      <path
        d="M208 104C218 122 214 154 192 170C184 176 180 162 188 146C195 131 196 114 192 100"
        fill="url(#vr-p1-gold)"
        stroke="#FFFFFF"
        strokeWidth="2"
      />

      {/* Main translucent violet-glass dome body */}
      <ellipse
        cx="130"
        cy="112"
        rx="78"
        ry="82"
        fill="url(#vr-p1-glass)"
        stroke="url(#vr-p1-gold)"
        strokeWidth="7"
      />

      {/* Overflowing golden coin pile INSIDE bottom half of glass piggy */}
      <g clipPath="url(#vr-p1-body-clip)">
        <ellipse cx="130" cy="180" rx="84" ry="48" fill="#D97706" />
        {/* Layered shiny golden coins */}
        <circle cx="76" cy="158" r="15" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="102" cy="148" r="16" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="130" cy="145" r="17" fill="#FEF08A" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="158" cy="149" r="16" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="183" cy="160" r="15" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="88" cy="170" r="16" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.5" />
        <circle cx="117" cy="166" r="17" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="144" cy="168" r="17" fill="#FEF08A" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="171" cy="172" r="16" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.5" />
        <circle cx="104" cy="182" r="15" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="132" cy="182" r="16" fill="#FBBF24" stroke="#FEF08A" strokeWidth="1.5" />
        <circle cx="159" cy="183" r="15" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
        {/* Tiny inner coin highlights */}
        <circle cx="102" cy="148" r="10" stroke="#FEF9C3" strokeWidth="1.4" strokeOpacity="0.8" />
        <circle cx="130" cy="145" r="11" stroke="#FFFFFF" strokeWidth="1.5" strokeOpacity="0.8" />
        <circle cx="158" cy="149" r="10" stroke="#FEF9C3" strokeWidth="1.4" strokeOpacity="0.8" />
        <circle cx="117" cy="166" r="10" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.7" />
        <circle cx="144" cy="168" r="10" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.7" />
      </g>

      {/* Glossy outer dome specular reflection */}
      <ellipse cx="130" cy="112" rx="78" ry="82" stroke="#FFFFFF" strokeWidth="2.5" strokeOpacity="0.7" />
      <path
        d="M72 78C86 42 122 30 156 36"
        stroke="#FFFFFF"
        strokeWidth="6"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />

      {/* Oval glowing snout on upper center */}
      <ellipse
        cx="130"
        cy="54"
        rx="34"
        ry="19"
        fill="url(#vr-p1-snout)"
        stroke="#FEF08A"
        strokeWidth="3.5"
      />
      <rect x="114" y="46" width="8" height="16" rx="4" fill="url(#vr-p1-gold)" stroke="#FFFBEB" strokeWidth="1.2" />
      <rect x="138" y="46" width="8" height="16" rx="4" fill="url(#vr-p1-gold)" stroke="#FFFBEB" strokeWidth="1.2" />

      {/* Caption inside dome */}
      <text
        x="130"
        y="91"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12"
        fontWeight="700"
        letterSpacing="0.2"
        opacity="0.95"
      >
        Mis Recompensas
      </text>

      {/* Central white capsule pill displaying "$ 1" / "$ 3" / "$ 5" */}
      <rect
        x="86"
        y="101"
        width="88"
        height="38"
        rx="19"
        fill="#EEF2FF"
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      <text
        x="130"
        y="129"
        textAnchor="middle"
        fill="#7C2D12"
        fontSize="26"
        fontWeight="900"
        fontStyle="italic"
        fontFamily="JetBrains Mono, monospace"
      >
        {formattedLabel}
      </text>

      {/* Cute chubby golden feet at bottom */}
      <ellipse cx="95" cy="186" rx="18" ry="15" fill="url(#vr-p1-gold)" stroke="#FFFFFF" strokeWidth="2.5" />
      <ellipse cx="165" cy="186" rx="18" ry="15" fill="url(#vr-p1-gold)" stroke="#FFFFFF" strokeWidth="2.5" />

      {/* Sparkle twinkles around piggy */}
      <path d="M196 28l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5 2.5-6.5z" fill="#FFFFFF" />
      <path d="M46 138l1.8 4.5 4.5 1.8-4.5 1.8-1.8 4.5-1.8-4.5-4.5-1.8 4.5-1.8 1.8-4.5z" fill="#FEF08A" />
      <path d="M214 146l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5 1.5-4z" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}
