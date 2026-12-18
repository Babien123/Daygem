/** Card art: a little ladder of words climbing from COLD to WARM. */
export function LadderCover() {
  const rungs = ["WARM", "WARD", "WORD", "CORD", "COLD"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <line x1="46" y1="8" x2="46" y2="96" stroke="#a8cf6e" strokeOpacity="0.5" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="114" y1="8" x2="114" y2="96" stroke="#a8cf6e" strokeOpacity="0.5" strokeWidth="2.5" strokeLinecap="round" />
      {rungs.map((w, i) => {
        const y = 10 + i * 17;
        const top = i === 0;
        return (
          <g key={w}>
            <rect x="50" y={y} width="60" height="13" rx="3" fill={top ? "#2f9e6a" : "#262b1f"} stroke={top ? "#5fd39b" : "#3e4a2f"} />
            <text x="80" y={y + 10} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="9" letterSpacing="2.5" fill={top ? "#fff" : "#cfd6c4"}>
              {w}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
