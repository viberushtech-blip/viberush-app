interface CoinIconProps {
  className?: string;
}

export function CoinIcon({ className = 'h-6 w-6' }: CoinIconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="16" fill="url(#vr-coin-outer)" />
      <circle cx="18" cy="18" r="12.5" fill="url(#vr-coin-inner)" />
      <circle cx="18" cy="18" r="12.5" stroke="#FEF08A" strokeWidth="1" strokeOpacity="0.7" />
      <path
        d="M18 10.5v15M21.2 14.3c0-1.4-1.4-2.3-3.2-2.3-1.8 0-3.2.9-3.2 2.2 0 1.4 1.2 2 3.2 2.5 2 .5 3.4 1.1 3.4 2.7 0 1.5-1.5 2.6-3.5 2.6-2 0-3.4-1-3.6-2.5"
        stroke="#92400E"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="vr-coin-outer" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF08A" />
          <stop offset="0.5" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="vr-coin-inner" x1="8" y1="6" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF9C3" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
    </svg>
  );
}

interface TreasureChestSvgProps {
  state: 'locked' | 'ready' | 'claimed';
  className?: string;
}

export function TreasureChestSvg({ state, className = 'h-12 w-12' }: TreasureChestSvgProps) {
  const isReady = state === 'ready';
  const isClaimed = state === 'claimed';

  const bodyFill = isClaimed ? '#CBD5E1' : isReady ? '#F59E0B' : '#EAB308';
  const bodyStroke = isClaimed ? '#64748B' : '#92400E';
  const lidFill = isClaimed ? '#94A3B8' : isReady ? '#FDE047' : '#FACC15';
  const trimFill = isClaimed ? '#E2E8F0' : isReady ? '#FFFBEB' : '#FEF08A';

  return (
    <svg viewBox="0 0 64 58" fill="none" className={className} aria-hidden="true">
      {isReady && (
        <ellipse cx="32" cy="31" rx="28" ry="22" fill="#FDE047" fillOpacity="0.32" />
      )}
      {isClaimed ? (
        /* Opened golden chest */
        <>
          <path
            d="M11 21C11 11.5 19.5 6 32 6C44.5 6 53 11.5 53 21H11Z"
            fill={lidFill}
            stroke={bodyStroke}
            strokeWidth="2"
          />
          <rect x="10" y="23" width="44" height="25" rx="6" fill={bodyFill} stroke={bodyStroke} strokeWidth="2" />
          <rect x="10" y="23" width="44" height="6" fill="#475569" fillOpacity="0.25" />
          <circle cx="32" cy="35" r="8" fill="#10B981" />
          <path d="M28.5 35l2.5 2.5 4.8-4.8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        /* Rich golden treasure chest */
        <>
          <path
            d="M10 25C10 14 19.5 8 32 8C44.5 8 54 14 54 25H10Z"
            fill={lidFill}
            stroke={bodyStroke}
            strokeWidth="2"
          />
          <rect
            x="10"
            y="25"
            width="44"
            height="24"
            rx="6"
            fill={bodyFill}
            stroke={bodyStroke}
            strokeWidth="2"
          />
          {/* Specular shine on lid */}
          <path
            d="M17 19C19 14.5 24 12 30 11.8"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          {/* Golden bands */}
          <rect x="18.5" y="10.5" width="4.5" height="37.5" fill={trimFill} fillOpacity="0.88" />
          <rect x="41" y="10.5" width="4.5" height="37.5" fill={trimFill} fillOpacity="0.88" />
          <rect x="10" y="23.5" width="44" height="4" fill="#B45309" fillOpacity="0.45" />
          {/* Center clasp */}
          <rect
            x="25.5"
            y="20.5"
            width="13"
            height="13"
            rx="3.5"
            fill={isReady ? '#FF2E63' : '#FEF9C3'}
            stroke={bodyStroke}
            strokeWidth="1.9"
          />
          <circle cx="32" cy="27" r="2.2" fill={isReady ? '#FFFFFF' : '#92400E'} />
          {/* Small gleam star when ready */}
          {isReady && (
            <path
              d="M52 8l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2L52 8z"
              fill="#FEF08A"
            />
          )}
        </>
      )}
    </svg>
  );
}

interface PiggyBankSvgProps {
  className?: string;
  label?: string;
}

export function PiggyBankSvg({ className = 'h-36 w-44', label = '$1' }: PiggyBankSvgProps) {
  return (
    <svg viewBox="0 0 220 156" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="vr-pg-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.55" />
          <stop offset="65%" stopColor="#F59E0B" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="vr-pg-gold" x1="56" y1="34" x2="164" y2="128" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF08A" />
          <stop offset="0.38" stopColor="#FBBF24" />
          <stop offset="0.82" stopColor="#D97706" />
          <stop offset="1" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="vr-pg-snout" x1="150" y1="68" x2="180" y2="102" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF3C7" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="vr-pg-badge" x1="88" y1="64" x2="126" y2="106" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF5F6D" />
          <stop offset="1" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="vr-pg-coin-a" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#FEF9C3" />
          <stop offset="0.55" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#B45309" />
        </linearGradient>
      </defs>

      {/* Ambient golden aura */}
      <ellipse cx="110" cy="82" rx="96" ry="64" fill="url(#vr-pg-glow)" />

      {/* Ground shadow */}
      <ellipse cx="108" cy="139" rx="64" ry="8" fill="#1E1B4B" fillOpacity="0.4" />

      {/* Surrounding gleaming coins */}
      {/* Top center dropping coin */}
      <g transform="translate(108, 22)">
        <circle r="15" fill="url(#vr-pg-coin-a)" stroke="#92400E" strokeWidth="2" />
        <circle r="11" stroke="#FEF9C3" strokeWidth="1.2" strokeOpacity="0.7" />
        <text x="0" y="5" textAnchor="middle" fill="#78350F" fontSize="14" fontWeight="800" fontFamily="JetBrains Mono, monospace">$</text>
      </g>

      {/* Left floating coins */}
      <g transform="translate(30, 56) rotate(-14)">
        <circle r="13" fill="url(#vr-pg-coin-a)" stroke="#92400E" strokeWidth="1.8" />
        <text x="0" y="4.5" textAnchor="middle" fill="#78350F" fontSize="11.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">$</text>
      </g>
      <g transform="translate(34, 114) rotate(12)">
        <ellipse cx="0" cy="4" rx="14" ry="7" fill="#B45309" />
        <ellipse cx="0" cy="0" rx="14" ry="7" fill="#FDE047" stroke="#92400E" strokeWidth="1.6" />
      </g>
      <g transform="translate(52, 126)">
        <ellipse cx="0" cy="4" rx="13" ry="6" fill="#B45309" />
        <ellipse cx="0" cy="0" rx="13" ry="6" fill="#FBBF24" stroke="#92400E" strokeWidth="1.5" />
      </g>

      {/* Right floating coins */}
      <g transform="translate(188, 52) rotate(16)">
        <circle r="12.5" fill="url(#vr-pg-coin-a)" stroke="#92400E" strokeWidth="1.8" />
        <text x="0" y="4" textAnchor="middle" fill="#78350F" fontSize="11" fontWeight="800" fontFamily="JetBrains Mono, monospace">$</text>
      </g>
      <g transform="translate(182, 118) rotate(-8)">
        <ellipse cx="0" cy="4" rx="14" ry="6.5" fill="#B45309" />
        <ellipse cx="0" cy="0" rx="14" ry="6.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.6" />
      </g>

      {/* Twinkle gleams */}
      <path d="M56 34l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="#FEF9C3" />
      <path d="M164 31l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8 1.8-4.2z" fill="#FEF08A" />
      <path d="M196 86l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3 1.3-3.2z" fill="#FFFFFF" fillOpacity="0.85" />

      {/* Curly golden tail */}
      <path
        d="M57 84C46 81 44 72 50 67C55 63 60 68 57 73"
        stroke="#FBBF24"
        strokeWidth="5.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Legs */}
      <rect x="78" y="110" width="16" height="23" rx="7" fill="#D97706" stroke="#92400E" strokeWidth="2" />
      <rect x="122" y="110" width="16" height="23" rx="7" fill="#D97706" stroke="#92400E" strokeWidth="2" />

      {/* Ear */}
      <path d="M133 50L151 35L151 62Z" fill="#FBBF24" stroke="#92400E" strokeWidth="2.2" strokeLinejoin="round" />

      {/* Main golden body */}
      <ellipse cx="108" cy="84" rx="53" ry="39" fill="url(#vr-pg-gold)" stroke="#92400E" strokeWidth="2.5" />

      {/* Specular glossy arc */}
      <path
        d="M72 67C82 54 100 49 122 52"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeOpacity="0.58"
      />

      {/* Coin slot */}
      <rect x="92" y="47" width="32" height="6" rx="3" fill="#78350F" />

      {/* Snout */}
      <ellipse cx="161" cy="83" rx="13" ry="16" fill="url(#vr-pg-snout)" stroke="#92400E" strokeWidth="2.2" />
      <ellipse cx="158" cy="81" rx="2.4" ry="3.2" fill="#78350F" />
      <ellipse cx="166" cy="81" rx="2.4" ry="3.2" fill="#78350F" />

      {/* Friendly eye */}
      <circle cx="139" cy="70" r="4.5" fill="#1E1B4B" />
      <circle cx="140.5" cy="68.5" r="1.6" fill="#FFFFFF" />

      {/* Central dynamic badge ($1 / $3 / $5) */}
      <circle cx="107" cy="86" r="21" fill="url(#vr-pg-badge)" stroke="#FEF08A" strokeWidth="3" />
      <text
        x="107"
        y="93.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="20"
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
      >
        {label}
      </text>
    </svg>
  );
}
