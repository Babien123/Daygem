/** Card art: a ranked list being reordered. */
export function RankItCover() {
  const rows = ["Brazil", "Japan", "Egypt", "Peru"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {rows.map((r, i) => (
        <g key={r} transform={`translate(${i === 2 ? 52 : 44} ${16 + i * 18})`}>
          <rect width="72" height="14" rx="3.5" fill={i === 2 ? "#2c2c35" : "#202028"} stroke={i === 2 ? "#c7b66a" : "rgba(255,255,255,0.1)"} />
          <text x="7" y="10" fontFamily="ui-monospace, monospace" fontSize="7" fill="#8a8a96">{i + 1}</text>
          <text x="18" y="10" fontFamily="ui-sans-serif, system-ui" fontWeight="600" fontSize="7.5" fill="#f2f0ea">{r}</text>
        </g>
      ))}
    </svg>
  );
}
