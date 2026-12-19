/** Card art: 3x + 4 = 19 with x boxed and filled in. */
export function SolveCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <text x="22" y="56" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="22" fill="#f2f0ea">3</text>
      <rect x="37" y="34" width="24" height="29" rx="5" fill="rgba(240,200,102,0.16)" stroke="#f0c866" strokeWidth="2" />
      <text x="49" y="56" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="20" fill="#f0c866">5</text>
      <text x="66" y="56" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="22" fill="#f2f0ea">+ 4 = 19</text>
      <text x="80" y="84" textAnchor="middle" fontFamily="ui-monospace, monospace" fontWeight="600" fontSize="10" fill="#5bd99a">3 × 5 + 4 = 19 ✓</text>
    </svg>
  );
}
