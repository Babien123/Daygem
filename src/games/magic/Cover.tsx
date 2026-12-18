/** Card art: a 3 × 3 square with row sums, one hole and the tile that fits it. */
export function MagicCover() {
  const vals = ["8", "1", "6", "3", "", "7", "4", "9", "2"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {vals.map((v, i) => {
        const x = 38 + (i % 3) * 24;
        const y = 14 + Math.floor(i / 3) * 24;
        const hole = v === "";
        return (
          <g key={i}>
            <rect x={x} y={y} width="21" height="21" rx="4" fill={hole ? "none" : "#26252c"} stroke={hole ? "#f0c866" : "#3a3842"} strokeWidth="1.4" strokeDasharray={hole ? "3 2" : undefined} />
            <text x={x + 10.5} y={y + 15} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="12" fill="#d8d5cc">{v}</text>
          </g>
        );
      })}
      {[0, 1, 2].map((r) => (
        <text key={r} x="118" y={29 + r * 24} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" fill={r === 1 ? "#f0c866" : "#5bd99a"}>15</text>
      ))}
      <rect x="128" y="62" width="22" height="24" rx="5" fill="#f0c866" stroke="#b8923c" />
      <text x="139" y="79" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="13" fill="#3b2c0c">5</text>
    </svg>
  );
}
