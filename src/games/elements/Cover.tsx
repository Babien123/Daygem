/** Card art: a periodic-table tile for gold with a wrong "Go" and the right "Au". */
export function ElementsCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="22" y="16" width="56" height="62" rx="8" fill="#1f1f26" stroke="#c7b66a" strokeWidth="1.5" />
      <text x="29" y="28" fontFamily="ui-monospace, monospace" fontSize="7" fill="#a8a6b4">79</text>
      <text x="50" y="57" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="24" fill="#f2f0ea">Au</text>
      <text x="50" y="70" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="600" fontSize="7" fill="#d8d6e0">Gold</text>
      <rect x="92" y="22" width="44" height="22" rx="5" fill="rgba(240,96,96,0.16)" stroke="#f06060" />
      <text x="114" y="37" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" fill="#f2f0ea" textDecoration="line-through">Go</text>
      <rect x="92" y="52" width="44" height="22" rx="5" fill="rgba(91,217,154,0.2)" stroke="#5bd99a" />
      <text x="114" y="67" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" fill="#f2f0ea">Au</text>
    </svg>
  );
}
