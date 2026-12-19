/** Card art: an arc with the start dot, a ⅔ mark and the measured part in gold. */
export function MidwayCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M30 78 A50 50 0 0 1 130 78" fill="none" stroke="#f2f0ea" strokeWidth="3" strokeLinecap="round" />
      <path d="M30 78 A50 50 0 0 1 105 35" fill="none" stroke="var(--cat-estimation)" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
      <circle cx="30" cy="78" r="6" fill="var(--cat-estimation)" />
      <circle cx="130" cy="78" r="5" fill="#0c0c0f" stroke="#f2f0ea" strokeWidth="2" />
      <line x1="101" y1="41.6" x2="109" y2="27.8" stroke="#ffe39a" strokeWidth="3" strokeLinecap="round" />
      <text x="70" y="70" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="20" fill="var(--cat-estimation)">⅔</text>
    </svg>
  );
}
