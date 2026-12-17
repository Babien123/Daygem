/** Card art: two lanes, the right one lit, with a MIRROR tag. */
export function SplitCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="34" y="14" width="42" height="72" rx="10" fill="#1e1e24" stroke="rgba(255,255,255,0.08)" />
      <rect x="84" y="14" width="42" height="72" rx="10" fill="#2a1d1c" stroke="#e07a6a" />
      <circle cx="105" cy="50" r="12" fill="#e07a6a" />
      <circle cx="105" cy="50" r="20" fill="none" stroke="#e07a6a" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M48 50h14m-5-5 5 5-5 5" stroke="#6b6975" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" transform="rotate(180 55 50)" />
      <rect x="56" y="88" width="48" height="10" rx="5" fill="#e07a6a" fillOpacity="0.18" />
      <text x="80" y="95.6" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="7" letterSpacing="1.2" fill="#e07a6a">MIRROR</text>
    </svg>
  );
}
