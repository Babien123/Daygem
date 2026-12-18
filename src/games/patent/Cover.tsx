/** Card art: a blueprint card above a timeline with a year marker. */
export function PatentCover() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="20" y="8" width="120" height="44" rx="7" fill="#1d1e24" stroke="#c7b66a" strokeOpacity="0.6" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line key={i} x1={20 + i * 20} y1="8" x2={20 + i * 20} y2="52" stroke="#c7b66a" strokeOpacity="0.08" />
      ))}
      <text x="30" y="22" fontFamily="ui-monospace, monospace" fontSize="6" letterSpacing="1" fill="#c7b66a">PATENT NO. 01</text>
      <text x="30" y="38" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" fill="#f6efd2">The telephone</text>
      <text x="80" y="70" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="14" fill="#f4f4f6">1876</text>
      <rect x="14" y="80" width="132" height="5" rx="2.5" fill="#6d5f36" />
      <circle cx="96" cy="82.5" r="5" fill="#c7b66a" stroke="#121216" strokeWidth="2" />
      {[14, 47, 80, 113, 146].map((x) => (
        <line key={x} x1={x} y1="89" x2={x} y2="93" stroke="rgba(255,255,255,0.3)" />
      ))}
    </svg>
  );
}
