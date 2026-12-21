/** Card art: a little coloured gadget and, to its right, its shadow on a lit wall. */
export function ShadowCover() {
  const parts = (fill: (c: string) => string, dx: number) => (
    <g transform={`translate(${dx} 0)`}>
      <rect x="18" y="38" width="30" height="30" rx="10" fill={fill("#a597ff")} />
      <circle cx="33" cy="32" r="9" fill={fill("#ffd36e")} />
      <polygon points="48,46 60,53 48,60" fill={fill("#5fd4c4")} />
      <rect x="12" y="50" width="9" height="12" fill={fill("#f07f9c")} />
    </g>
  );
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="88" y="14" width="62" height="72" rx="8" fill="#2e2a40" stroke="#4a4560" />
      <ellipse cx="112" cy="32" rx="20" ry="14" fill="#4a4560" opacity="0.7" />
      {parts(() => "#09090d", 82)}
      <ellipse cx="36" cy="80" rx="24" ry="3" fill="#000" opacity="0.5" />
      {parts((c) => c, 3)}
      <path d="M70 50 L80 50 M76 46 L80 50 L76 54" stroke="#8d86b0" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
