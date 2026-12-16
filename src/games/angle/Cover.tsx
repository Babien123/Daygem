/** Card art: two arms and the arc between them. */
export function AngleCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M60 72 L84 72 A24 24 0 0 0 76 54 Z" fill="var(--cat-estimation)" opacity="0.35" />
      <line x1="60" y1="72" x2="130" y2="72" stroke="#f2f0ea" strokeWidth="3" strokeLinecap="round" />
      <line x1="60" y1="72" x2="96" y2="18" stroke="#f2f0ea" strokeWidth="3" strokeLinecap="round" />
      <text x="104" y="58" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="16" fill="var(--cat-estimation)">
        ?°
      </text>
    </svg>
  );
}
