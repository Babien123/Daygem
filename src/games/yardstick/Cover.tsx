/** Card art: a white reference line and a gold one being drawn at an angle. */
export function YardstickCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <line x1="22" y1="26" x2="88" y2="26" stroke="#f2f0ea" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="108" y1="88" x2="146" y2="24" stroke="rgba(255,255,255,0.2)" strokeWidth="2" strokeDasharray="3 4" />
      <line x1="108" y1="88" x2="133" y2="46" stroke="var(--cat-estimation)" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="108" cy="88" r="5" fill="var(--cat-estimation)" />
      <circle cx="133" cy="46" r="5" fill="#fff" />
      <text x="40" y="62" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="18" fill="var(--cat-estimation)">= ?</text>
    </svg>
  );
}
