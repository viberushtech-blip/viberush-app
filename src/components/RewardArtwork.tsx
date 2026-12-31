interface CoinIconProps {
  className?: string;
}

export function CoinIcon({ className = 'h-6 w-6' }: CoinIconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="16" fill="url(#vr-coin-outer)" />
      <circle cx="18" cy="18" r="12.5" fill="url(#vr-coin-inner)" />
      <circle cx="18" cy="18" r="12.5" stroke="#FEF08A" strokeWidth="1" strokeOpacity="0.65" />
      <path
        d="M18 10.5v15M21.2 14.3c0-1.4-1.4-2.3-3.2-2.3-1.8 0-3.2.9-3.2 2.2 0 1.4 1.2 2 3.2 2.5 2 .5 3.4 1.1 3.4 2.7 0 1.5-1.5 2.6-3.5 2.6-2 0-3.4-1-3.6-2.5"
        stroke="#92400E"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="vr-coin-outer" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="0.55" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="vr-coin-inner" x1="8" y1="6" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF08A" />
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

  const bodyFill = isClaimed ? '#64748B' : isReady ? '#EA580C' : '#475569';
  const lidFill = isClaimed ? '#94A3B8' : isReady ? '#F59E0B' : '#64748B';
  const trimFill = isClaimed ? '#CBD5E1' : isReady ? '#FEF08A' : '#94A3B8';

  return (
    <svg viewBox="0 0 64 56" fill="none" className={className} aria-hidden="true">
      {isReady && (
        <ellipse cx="32" cy="30" rx="26" ry="20" fill="#FBBF24" fillOpacity="0.22" />
      )}
      {isClaimed ? (
        /* Open claimed chest */
        <>
          <path
            d="M12 22C12 13 20 8 32 8C44 8 52 13 52 22H12Z"
            fill={lidFill}
            stroke="#334155"
            strokeWidth="2"
          />
          <rect
            x="10"
            y="24"
            width="44"
            height="24"
            rx="5"
            fill={bodyFill}
            stroke="#334155"
            strokeWidth="2"
          />
          <rect x="10" y="24" width="44" height="5" fill="#1E293B" fillOpacity="0.35" />
          <rect x="27" y="28" width="10" height="9" rx="2" fill={trimFill} />
          <circle cx="32" cy="32.5" r="2" fill="#334155" />
        </>
      ) : (
        /* Closed locked / ready chest */
        <>
          <path
            d="M10 26C10 15.5 19.5 10 32 10C44.5 10 54 15.5 54 26H10Z"
            fill={lidFill}
            stroke={isReady ? '#9A3412' : '#334155'}
            strokeWidth="2"
          />
          <rect
            x="10"
            y="26"
            width="44"
            height="22"
            rx="5"
            fill={bodyFill}
            stroke={isReady ? '#9A3412' : '#334155'}
            strokeWidth="2"
          />
          <rect x="18" y="12" width="4.5" height="36" fill={trimFill} fillOpacity="0.9" />
          <rect x="41.5" y="12" width="4.5" height="36" fill={trimFill} fillOpacity="0.9" />
          <rect x="10" y="24" width="44" height="4" fill={trimFill} />
          <rect
            x="26.5"
            y="22"
            width="11"
            height="11"
            rx="2.5"
            fill={isReady ? '#FDE047' : '#CBD5E1'}
            stroke={isReady ? '#9A3412' : '#334155'}
            strokeWidth="1.8"
          />
          <circle cx="32" cy="27.5" r="2" fill={isReady ? '#92400E' : '#475569'} />
        </>
      )}
    </svg>
  );
}

interface PiggyBankSvgProps {
  className?: string;
}

export function PiggyBankSvg({ className = 'h-24 w-24' }: PiggyBankSvgProps) {
  return (
    <svg viewBox="0 0 120 100" fill="none" className={className} aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="60" cy="88" rx="34" ry="6" fill="#0F172A" fillOpacity="0.18" />
      {/* Coin entering slot */}
      <circle cx="60" cy="18" r="11" fill="url(#vr-piggy-coin)" stroke="#B45309" strokeWidth="1.8" />
      <text
        x="60"
        y="22.5"
        textAnchor="middle"
        fill="#78350F"
        fontSize="12"
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
      >
        $
      </text>
      {/* Tail */}
      <path
        d="M23 56C16 54 14 48 18 44C21 41 25 44 23 48"
        stroke="#FB7185"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      {/* Legs */}
      <rect x="38" y="72" width="11" height="14" rx="5" fill="#E11D48" />
      <rect x="70" y="72" width="11" height="14" rx="5" fill="#E11D48" />
      {/* Ear */}
      <path d="M77 32L88 22L89 40Z" fill="#FB7185" stroke="#BE123C" strokeWidth="1.6" strokeLinejoin="round" />
      {/* Body */}
      <ellipse cx="60" cy="57" rx="35" ry="26" fill="url(#vr-piggy-body)" stroke="#BE123C" strokeWidth="2" />
      {/* Snout */}
      <ellipse cx="95" cy="56" rx="9" ry="11" fill="#FDA4AF" stroke="#BE123C" strokeWidth="2" />
      <circle cx="93" cy="54" r="1.8" fill="#881337" />
      <circle cx="98" cy="54" r="1.8" fill="#881337" />
      {/* Eye */}
      <circle cx="79" cy="48" r="3.2" fill="#0F172A" />
      <circle cx="80" cy="46.8" r="1.1" fill="#FFFFFF" />
      {/* Coin slot */}
      <rect x="49" y="34" width="22" height="4.5" rx="2.2" fill="#881337" />
      {/* Label $1 */}
      <text
        x="57"
        y="63"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="16"
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
      >
        $1
      </text>
      <defs>
        <linearGradient id="vr-piggy-body" x1="25" y1="30" x2="95" y2="85" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FB7185" />
          <stop offset="1" stopColor="#E11D48" />
        </linearGradient>
        <linearGradient id="vr-piggy-coin" x1="50" y1="8" x2="70" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF08A" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
    </svg>
  );
}
