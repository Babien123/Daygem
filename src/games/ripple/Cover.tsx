/** Card art: misty water with one clear porthole, ring arcs crossing it, and the hidden stone's spot. */
export function RippleCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <clipPath id="ripple-cover-win">
          <circle cx="104" cy="44" r="26" />
        </clipPath>
      </defs>
      <rect width="160" height="100" fill="#26242b" />
      <circle cx="104" cy="44" r="26" fill="#141a1f" />
      <g clipPath="url(#ripple-cover-win)" fill="none" stroke="#e2eef5" strokeWidth="1.6">
        <circle cx="42" cy="64" r="44" opacity="0.9" />
        <circle cx="42" cy="64" r="58" opacity="0.7" />
        <circle cx="42" cy="64" r="72" opacity="0.5" />
        <circle cx="42" cy="64" r="86" opacity="0.3" />
      </g>
      <circle cx="104" cy="44" r="26" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
      <circle cx="42" cy="64" r="11" fill="none" stroke="rgba(255,227,154,0.4)" strokeWidth="1.2" strokeDasharray="2 2.5" />
      <circle cx="42" cy="64" r="4" fill="var(--cat-estimation)" />
    </svg>
  );
}
