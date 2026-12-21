/** Card art: a woven strand, half the letters lifted onto the upper thread. */
export function WeaveCover() {
  const letters = ["S", "M", "A", "O", "O", "L", "N", "T"];
  const up = [true, false, true, false, false, true, false, true];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <line x1="10" y1="34" x2="150" y2="34" stroke="#a8cf6e" strokeOpacity="0.55" strokeWidth="1.5" />
      <line x1="10" y1="66" x2="150" y2="66" stroke="#8f86d6" strokeOpacity="0.55" strokeWidth="1.5" />
      <polyline points={letters.map((_, i) => `${18 + i * 17.7},${up[i] ? 34 : 66}`).join(" ")} fill="none" stroke="#f2f0ea" strokeOpacity="0.18" strokeWidth="1.2" strokeDasharray="2 3" />
      {letters.map((ch, i) => {
        const x = 18 + i * 17.7;
        const y = up[i] ? 34 : 66;
        return (
          <g key={i}>
            <rect x={x - 7.5} y={y - 10} width="15" height="20" rx="4" fill={up[i] ? "#3d4a2a" : "#252333"} stroke={up[i] ? "#a8cf6e" : "#8f86d6"} strokeOpacity="0.8" />
            <text x={x} y={y + 4} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="11" fill="#f2f0ea">
              {ch}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
