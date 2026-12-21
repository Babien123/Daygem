/** Card art: a pool of lantern light in a dark maze, the flame leaning toward glowing stairs. */
export function LanternCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="lantern-glow" cx="0.42" cy="0.6" r="0.5">
          <stop offset="0" stopColor="#f3b45a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#f3b45a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="160" height="100" fill="#07060b" />
      <rect width="160" height="100" fill="url(#lantern-glow)" />
      <g stroke="#ecd6aa" strokeWidth="3" strokeLinecap="round" opacity="0.85">
        <path d="M40 30 H88 V46" />
        <path d="M40 30 V82" />
        <path d="M56 46 V66 H76" />
        <path d="M100 82 H56" />
        <path d="M88 64 V82" />
      </g>
      <g stroke="#6b5fae" strokeWidth="3" strokeLinecap="round" opacity="0.4">
        <path d="M104 18 H140 V40" />
        <path d="M120 40 V62" />
      </g>
      <g transform="translate(130 54)">
        <circle r="12" fill="#5fd0b0" opacity="0.2" />
        <rect x="-8" y="-7" width="16" height="4" fill="#5fd0b0" />
        <rect x="-6.5" y="-1.5" width="13" height="4" fill="#3c9e84" />
        <rect x="-5" y="4" width="10" height="4" fill="#25695a" />
      </g>
      <g transform="translate(68 58)">
        <rect x="-6" y="-8" width="12" height="13" fill="none" stroke="#8a7fb8" strokeWidth="1.6" />
        <rect x="-7" y="5" width="14" height="4" fill="#3a3048" />
        <path d="M9 -12 Q2 -6 0 2 Q-4 -4 9 -12Z" fill="#f3cf6a" />
        <circle cx="2" cy="-3" r="1.6" fill="#fff6dc" />
      </g>
      <path d="M58 72 l3 -4 h4 l3 4 l-5 5z" fill="#f08fb8" />
    </svg>
  );
}
