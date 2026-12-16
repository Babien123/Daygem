/** Card art: a stopwatch whose readout has gone dark. */
export function TickCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="80" cy="54" r="30" fill="#17171c" stroke="#3a3a44" strokeWidth="3" />
      <rect x="74" y="16" width="12" height="7" rx="2" fill="#3a3a44" />
      <line x1="80" y1="54" x2="96" y2="36" stroke="var(--cat-estimation)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="80" cy="54" r="3" fill="var(--cat-estimation)" />
      <text x="80" y="78" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="10" fill="#6b6b76">
        ?.??
      </text>
    </svg>
  );
}
