/** Card art: a register with ticks and one dashed, absent slot. */
export function RollCallCover() {
  const names = ["Mercury", "Venus", "Earth", null, "Jupiter", "Saturn"];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="14" y="8" width="132" height="84" rx="9" fill="#141418" stroke="rgba(255,255,255,0.1)" />
      {names.map((n, i) => {
        const x = 22 + (i % 2) * 60;
        const y = 16 + Math.floor(i / 2) * 25;
        const gap = n === null;
        return (
          <g key={i}>
            <rect x={x} y={y} width="56" height="19" rx="5" fill={gap ? "rgba(199,182,106,0.08)" : "rgba(255,255,255,0.04)"} stroke={gap ? "#c7b66a" : "rgba(255,255,255,0.12)"} strokeDasharray={gap ? "3 2" : undefined} />
            <circle cx={x + 9} cy={y + 9.5} r="4.5" fill={gap ? "none" : "#c7b66a"} stroke={gap ? "#c7b66a" : "none"} />
            <text x={x + 9} y={y + 12} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="6" fill={gap ? "#c7b66a" : "#1d1606"}>{gap ? "?" : "✓"}</text>
            <text x={x + 17} y={y + 12.5} fontFamily="ui-sans-serif, system-ui" fontWeight="700" fontSize="7" fontStyle={gap ? "italic" : "normal"} fill={gap ? "#c7b66a" : "#d8d6de"}>{gap ? "absent" : n}</text>
          </g>
        );
      })}
    </svg>
  );
}
