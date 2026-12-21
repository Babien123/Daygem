/** Card art: a dark felt table, a ball with a gold path banking off two cushions, a marker on the rail. */
export function CaromCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="10" y="12" width="140" height="76" rx="7" fill="#2a2420" />
      <rect x="18" y="20" width="124" height="60" rx="2" fill="#15312a" />
      <polyline points="40,64 92,22 142,56 120,80" fill="none" stroke="#ffe39a" strokeWidth="2" strokeLinejoin="round" strokeDasharray="4 3" />
      <circle cx="40" cy="64" r="5" fill="#f2ece0" />
      <circle cx="92" cy="22" r="3" fill="none" stroke="#ffe39a" strokeWidth="1.2" />
      <circle cx="142" cy="56" r="3" fill="none" stroke="#ffe39a" strokeWidth="1.2" />
      <path d="M120 74 L125 80 L120 86 L115 80Z" fill="var(--cat-estimation)" />
    </svg>
  );
}
