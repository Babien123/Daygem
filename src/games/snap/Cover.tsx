/** Card art: a bullseye with a hit ripple and a smaller drifting target. */
export function SnapCover() {
  const c = "var(--cat-reaction)";
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <circle cx="62" cy="50" r="22" fill={c} />
      <circle cx="62" cy="50" r="14" fill="#fff" />
      <circle cx="62" cy="50" r="9" fill={c} />
      <circle cx="62" cy="50" r="3" fill="#fff" />
      <circle cx="62" cy="50" r="30" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
      <circle cx="118" cy="32" r="9" fill={c} opacity="0.9" />
      <circle cx="118" cy="32" r="3.5" fill="#fff" />
      <path d="M100 40 l-8 4 M98 46 l-9 1" stroke="#fff" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
