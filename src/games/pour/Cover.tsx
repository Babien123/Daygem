/** Card art: a cocktail glass filling from a bottle, with the target line. */
export function PourCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <clipPath id="pour-cover-in">
          <path d="M50 22 L110 22 L84 76 L76 76 Z" />
        </clipPath>
        <linearGradient id="pour-cover-liq" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd36b" />
          <stop offset="1" stopColor="#d98a2b" />
        </linearGradient>
      </defs>
      <path d="M86 8 L92 3 L118 -14 L128 -2 L100 14 L94 14 Z" fill="#26323a" stroke="#5c6d77" />
      <rect x="78.5" y="10" width="3" height="40" rx="1.5" fill="#ffd36b" />
      <rect x="40" y="48" width="80" height="40" fill="url(#pour-cover-liq)" clipPath="url(#pour-cover-in)" />
      <path d="M50 22 L76 76 L84 76 L110 22" fill="none" stroke="#e9eef8" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M79 76 L79 90 M64 92 L96 92" stroke="#e9eef8" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="56" y1="36" x2="104" y2="36" stroke="var(--cat-estimation)" strokeWidth="1.6" strokeDasharray="4 3" />
    </svg>
  );
}
