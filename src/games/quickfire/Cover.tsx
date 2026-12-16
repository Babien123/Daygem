/** Card art: a sum with a doubtful answer and right/wrong buttons. */
export function QuickfireCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <text x="80" y="50" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="18" fill="#f2f0ea">
        7 × 8 = <tspan fill="#f0c866">54</tspan>
      </text>
      <rect x="44" y="62" width="34" height="16" rx="4" fill="rgba(91,217,154,0.2)" stroke="#5bd99a" />
      <rect x="82" y="62" width="34" height="16" rx="4" fill="rgba(217,83,74,0.2)" stroke="#d9534a" />
      <text x="61" y="73" textAnchor="middle" fontSize="8" fontWeight="700" fill="#5bd99a">✓</text>
      <text x="99" y="73" textAnchor="middle" fontSize="8" fontWeight="700" fill="#ff8a80">✕</text>
    </svg>
  );
}
