/** Card art: scrambled letter tiles above an answer half spelled out. */
export function JumbleCover() {
  const tiles = ["N", "A", "O", "P", "I"];
  const answer = ["P", "I", "A", "", ""];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {answer.map((ch, i) => (
        <g key={`a${i}`}>
          <line x1={34 + i * 20} x2={50 + i * 20} y1="44" y2="44" stroke={ch ? "#a8cf6e" : "#3a3a44"} strokeWidth="2" />
          <text x={42 + i * 20} y="38" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="14" fill="#f2f0ea">
            {ch}
          </text>
        </g>
      ))}
      {tiles.map((ch, i) => (
        <g key={i} transform={`rotate(${(i - 2) * 4} ${42 + i * 20} 72)`} opacity={["P", "I", "A"].includes(ch) ? 0.25 : 1}>
          <rect x={33 + i * 20} y="62" width="18" height="18" rx="4" fill="#2a3322" stroke="#5f7a3f" />
          <text x={42 + i * 20} y="75" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" fill="#f2f0ea">
            {ch}
          </text>
        </g>
      ))}
    </svg>
  );
}
