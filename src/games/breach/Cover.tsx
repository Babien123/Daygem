/** Card art: a pawn slipping through a gap in the enemy line. */
export function BreachCover() {
  const cells: Array<[number, number, "y" | "a" | "r"]> = [
    [0, 0, "a"], [1, 0, "a"], [3, 0, "a"], [4, 0, "a"], [0, 1, "a"], [4, 1, "a"],
    [2, 1, "y"], [1, 2, "r"], [3, 3, "y"], [0, 4, "y"], [1, 4, "y"], [4, 4, "y"],
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="brY" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fffdf6" /><stop offset="1" stopColor="#bdb59f" /></radialGradient>
        <radialGradient id="brA" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#8d9ab8" /><stop offset="1" stopColor="#2a3142" /></radialGradient>
      </defs>
      {Array.from({ length: 25 }, (_, i) => (
        <rect key={i} x={45 + (i % 5) * 17} y={8 + Math.floor(i / 5) * 17} width="17" height="17" fill={(i + Math.floor(i / 5)) % 2 ? "#181b23" : "#1f232d"} />
      ))}
      {cells.map(([x, y, k]) => (k === "r" ? <rect key={`${x}${y}`} x={45 + x * 17 + 3} y={8 + y * 17 + 3} width="11" height="11" rx="3" fill="#454952" /> : <circle key={`${x}${y}`} cx={45 + x * 17 + 8.5} cy={8 + y * 17 + 8.5} r="6" fill={k === "y" ? "url(#brY)" : "url(#brA)"} />))}
      <path d="M87 35 l0 -16" stroke="#9be3b4" strokeWidth="1.6" strokeDasharray="2 2" />
    </svg>
  );
}
