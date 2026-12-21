/** Card art: words linked by their overlapping last two letters. */
export function ChainCover() {
  const words = [
    { head: "STO", tail: "NE", y: 22 },
    { head: "", tail: "AR", mid: "NE", y: 50 },
    { head: "", tail: "CH", mid: "AR", y: 78 },
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <path d="M100 30 C112 36 112 40 74 42 M100 58 C114 64 114 68 88 70" fill="none" stroke="#a8cf6e" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="3 3" />
      {words.map((w, i) => {
        const x = [34, 52, 66][i]!;
        return (
          <g key={i}>
            <rect x={x - 4} y={w.y - 11} width={i === 0 ? 74 : 58} height="20" rx="6" fill="#1f2219" stroke="#a8cf6e" strokeOpacity="0.4" />
            <text x={x + 2} y={w.y + 3.5} fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="12" letterSpacing="1.5">
              <tspan fill={i === 0 ? "#a8a6b4" : "#a8cf6e"}>{i === 0 ? w.head : w.mid}</tspan>
              <tspan fill={i === 0 ? "#a8cf6e" : "#f2f0ea"}>{i === 0 ? w.tail : w.tail}</tspan>
            </text>
          </g>
        );
      })}
    </svg>
  );
}
