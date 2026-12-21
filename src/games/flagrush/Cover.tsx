/** Card art: a flag flying in with speed lines, two answer pills below. */
export function FlagRushCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <g stroke="#8a7cff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round">
        <line x1="22" y1="20" x2="44" y2="20" />
        <line x1="14" y1="30" x2="42" y2="30" />
        <line x1="24" y1="40" x2="44" y2="40" />
      </g>
      <g transform="rotate(-6 80 30)">
        <rect x="54" y="12" width="20" height="36" fill="#1e4fa8" />
        <rect x="74" y="12" width="20" height="36" fill="#f4f4f4" />
        <rect x="94" y="12" width="20" height="36" fill="#d33a3a" />
        <rect x="54" y="12" width="60" height="36" rx="2" fill="none" stroke="#ffffff" strokeOpacity="0.2" />
      </g>
      <rect x="22" y="66" width="56" height="22" rx="5" fill="#1f3a2e" stroke="#5bd99a" />
      <rect x="82" y="66" width="56" height="22" rx="5" fill="#1f1f26" stroke="#3a3a44" />
      <rect x="34" y="75.5" width="32" height="3" rx="1.5" fill="#9be8c2" />
      <rect x="94" y="75.5" width="32" height="3" rx="1.5" fill="#5a5a66" />
    </svg>
  );
}
