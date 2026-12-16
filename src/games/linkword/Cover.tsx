/** Card art: three words pointing at one set of letter boxes. */
export function LinkwordCover() {
  const words = ["SUN", "MOON", "STAR"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {words.map((w, i) => (
        <g key={w}>
          <text x="64" y={30 + i * 22} textAnchor="end" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="12" fill="#f2f0ea">{w}</text>
          {[0, 1, 2, 3, 4].map((k) => (
            <rect key={k} x={70 + k * 15} y={19 + i * 22} width="13" height="15" rx="3" fill={k < 2 ? "rgba(168,207,110,0.2)" : "#17171c"} stroke={k < 2 ? "#a8cf6e" : "#3a3a44"} />
          ))}
          <text x="76.5" y={30.5 + i * 22} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="9" fill="#f2f0ea">L</text>
          <text x="91.5" y={30.5 + i * 22} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="9" fill="#f2f0ea">I</text>
        </g>
      ))}
    </svg>
  );
}
