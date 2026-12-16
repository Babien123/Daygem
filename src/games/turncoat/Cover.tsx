/** Card art: a corner of the board mid-flip. */
export function TurncoatCover() {
  const cells: Array<[number, number, "y" | "a" | "r" | "f"]> = [
    [0, 0, "a"], [1, 0, "a"], [2, 0, "y"], [3, 0, "r"],
    [0, 1, "y"], [1, 1, "f"], [2, 1, "y"], [3, 1, "a"],
    [1, 2, "y"], [2, 2, "a"], [3, 2, "a"],
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="tcY" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fffdf6" /><stop offset="1" stopColor="#bdb59f" /></radialGradient>
        <radialGradient id="tcA" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#5b6479" /><stop offset="1" stopColor="#181b23" /></radialGradient>
      </defs>
      <rect x="34" y="8" width="92" height="70" rx="8" fill="#14161c" stroke="#3b4152" />
      {cells.map(([x, y, k]) => {
        const cx = 48 + x * 21;
        const cy = 22 + y * 21;
        if (k === "r") return <path key={`${x}${y}`} d={`M${cx - 7} ${cy - 5} L${cx + 2} ${cy - 8} L${cx + 8} ${cy - 2} L${cx + 6} ${cy + 7} L${cx - 5} ${cy + 7} Z`} fill="#454952" />;
        if (k === "f") return <ellipse key={`${x}${y}`} cx={cx} cy={cy} rx="3.5" ry="8" fill="url(#tcY)" stroke="#9aa7c7" strokeWidth="1" />;
        return <circle key={`${x}${y}`} cx={cx} cy={cy} r="8" fill={k === "y" ? "url(#tcY)" : "url(#tcA)"} stroke={k === "a" ? "#9aa7c7" : "none"} strokeOpacity="0.6" />;
      })}
      <circle cx="69" cy="64" r="2.5" fill="#9aa7c7" opacity="0.7" />
      <circle cx="111" cy="64" r="2.5" fill="#9aa7c7" opacity="0.7" />
    </svg>
  );
}
