/** Card art: a statement card mid-swipe, with Fact and Fiction stamps. */
export function FactOrFictionCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="34" y="14" width="92" height="62" rx="9" fill="#18171c" transform="rotate(4 80 45)" />
      <g transform="rotate(-7 80 45)">
        <rect x="34" y="12" width="92" height="62" rx="9" fill="#24222a" stroke="#c7b66a" strokeOpacity="0.6" />
        <text x="80" y="40" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="10" fill="#f6efd2">Bats are</text>
        <text x="80" y="53" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="10" fill="#f6efd2">blind.</text>
        <g transform="rotate(12 106 24)">
          <rect x="88" y="17" width="38" height="13" rx="3" fill="none" stroke="#e0a54a" strokeWidth="1.8" />
          <text x="107" y="26.6" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="7.5" letterSpacing="0.6" fill="#e0a54a">FICTION</text>
        </g>
      </g>
      <rect x="18" y="82" width="58" height="14" rx="5" fill="#33281a" stroke="#e0a54a" strokeOpacity="0.6" />
      <text x="47" y="91.6" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="7.5" fill="#f3d29e">Fiction</text>
      <rect x="84" y="82" width="58" height="14" rx="5" fill="#1d3226" stroke="#4fbf8b" strokeOpacity="0.6" />
      <text x="113" y="91.6" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="7.5" fill="#bfeed6">Fact</text>
    </svg>
  );
}
