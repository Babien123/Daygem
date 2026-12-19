/** Card art: a glowing ribbon curling toward a gem. */
export function CoilCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="coG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#5fd0b0" /><stop offset="1" stopColor="#a497ff" /></linearGradient>
        <filter id="coB"><feGaussianBlur stdDeviation="2.4" /></filter>
      </defs>
      {Array.from({ length: 60 }, (_, i) => (
        <circle key={i} cx={20 + (i % 12) * 11} cy={10 + Math.floor(i / 12) * 18} r="0.7" fill="#ffffff" opacity="0.12" />
      ))}
      <path d="M30 78 H70 V40 H100 V60 H118" stroke="url(#coG)" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#coB)" opacity="0.6" />
      <path d="M30 78 H70 V40 H100 V60 H118" stroke="url(#coG)" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="120" cy="58" r="1.3" fill="#14121c" />
      <circle cx="120" cy="62" r="1.3" fill="#14121c" />
      <path d="M138 52 l6 6 l-6 8 l-6 -8z" fill="#f3cf6a" />
      <path d="M138 52 l6 6 l-6 2 l-6 -2z" fill="#fff" opacity="0.5" />
    </svg>
  );
}
