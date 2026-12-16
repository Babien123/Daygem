/** Card art: a target and a few selected number tiles. */
export function SumUpCover() {
  const vals = [3, 7, 2, 9, 5, 1, 8, 4, 6];
  const sel = new Set([1, 4, 6]);
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <text x="40" y="44" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="22" fill="#f0c866">20</text>
      <text x="40" y="58" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="6" fill="#8a8a96">TARGET</text>
      {vals.map((v, i) => (
        <g key={i} transform={`translate(${76 + (i % 3) * 20} ${20 + Math.floor(i / 3) * 20})`}>
          <rect width="17" height="17" rx="4" fill={sel.has(i) ? "rgba(240,200,102,0.45)" : "#24242c"} stroke={sel.has(i) ? "#f0c866" : "rgba(255,255,255,0.1)"} />
          <text x="8.5" y="12" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="9" fill="#f2f0ea">{v}</text>
        </g>
      ))}
    </svg>
  );
}
