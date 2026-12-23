export function StarIcon({ filled, className = 'w-6 h-6' }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.4l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.06 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z"
        fill={filled ? '#facc15' : 'rgba(255,255,255,0.2)'}
        stroke={filled ? '#b45309' : 'rgba(255,255,255,0.35)'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#fbbf24" stroke="#b45309" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="6.5" fill="none" stroke="#fef08a" strokeWidth="1.3" />
      <path d="M12 7.5v9M9.5 10.2h5M9.5 13.8h5" stroke="#92400e" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function TitleLockupSVG() {
  return (
    <svg
      viewBox="0 0 540 165"
      className="w-full max-w-[460px] h-auto drop-shadow-[0_10px_22px_rgba(12,10,8,0.5)]"
      role="img"
      aria-label="Brothers at Home — الأخوان في البيت"
    >
      {/* Cozy House Roof Emblem */}
      <g transform="translate(270, 32)">
        <path
          d="M-54 12 L0 -26 L54 12"
          fill="none"
          stroke="#facc15"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M-38 10 V32 H38 V10" fill="rgba(30,24,18,0.82)" stroke="#fef08a" strokeWidth="2.5" />
        {/* Zain blue & Yasser red twin windows */}
        <rect x="-24" y="13" width="16" height="14" rx="3" fill="#3b82f6" stroke="#eff6ff" strokeWidth="1.5" />
        <rect x="8" y="13" width="16" height="14" rx="3" fill="#ef4444" stroke="#fef2f2" strokeWidth="1.5" />
        <rect x="24" y="-19" width="9" height="18" rx="1.5" fill="#f59e0b" />
      </g>

      {/* Main Arabic Title */}
      <text
        x="270"
        y="108"
        textAnchor="middle"
        fill="#fffaf0"
        stroke="#2b1d08"
        strokeWidth="7"
        paintOrder="stroke fill"
        style={{
          fontFamily: "'Cairo', system-ui, sans-serif",
          fontSize: '49px',
          fontWeight: 900,
        }}
      >
        الأخوان في البيت
      </text>

      {/* English Subtitle Ribbon */}
      <g transform="translate(270, 140)">
        <rect x="-128" y="-17" width="256" height="30" rx="8" fill="#2b1d08" stroke="#facc15" strokeWidth="2" />
        <text
          x="0"
          y="4"
          textAnchor="middle"
          fill="#fde047"
          style={{
            fontFamily: "'Fredoka', system-ui, sans-serif",
            fontSize: '18px',
            fontWeight: 700,
            letterSpacing: '0.06em',
          }}
        >
          BROTHERS AT HOME
        </text>
      </g>
    </svg>
  );
}
