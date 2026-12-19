/** Card art: a glowing ball rolling toward a wall with a gold line across it. */
export function EclipseCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="26" cy="52" r="6" fill="#ffd77a" opacity="0.15" />
      <circle cx="36" cy="52" r="7" fill="#ffd77a" opacity="0.3" />
      <circle cx="48" cy="52" r="8" fill="#ffd77a" />
      <rect x="70" y="28" width="62" height="48" rx="5" fill="#25222b" stroke="rgba(255,255,255,0.18)" />
      <line x1="112" y1="16" x2="112" y2="27" stroke="var(--cat-estimation)" strokeWidth="3" strokeLinecap="round" />
      <line x1="112" y1="77" x2="112" y2="88" stroke="var(--cat-estimation)" strokeWidth="3" strokeLinecap="round" />
      <line x1="112" y1="32" x2="112" y2="72" stroke="var(--cat-estimation)" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
    </svg>
  );
}
