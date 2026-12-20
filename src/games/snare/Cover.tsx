/** Card art: a stone about to be snared on a dark board. */
export function SnareCover() {
  const S = 15;
  const stones: Array<[number, number, "y" | "a"]> = [
    [3, 1, "y"], [2, 2, "y"], [4, 2, "y"], [3, 2, "a"], [4, 3, "a"], [2, 3, "a"], [5, 2, "a"], [1, 3, "y"],
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="snY" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fffdf6" /><stop offset="1" stopColor="#bdb59f" /></radialGradient>
        <radialGradient id="snA" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#5b6479" /><stop offset="1" stopColor="#181b23" /></radialGradient>
      </defs>
      <rect x="28" y="2" width="104" height="96" rx="8" fill="#15171d" stroke="#323848" />
      {Array.from({ length: 6 }, (_, k) => (
        <g key={k} stroke="#3a4152" strokeWidth="1">
          <line x1={42} x2={42 + 5 * S} y1={13 + k * S} y2={13 + k * S} />
          <line y1={13} y2={13 + 5 * S} x1={42 + k * S} x2={42 + k * S} />
        </g>
      ))}
      {stones.map(([x, y, k]) => (
        <circle key={`${x}${y}`} cx={42 + x * S} cy={13 + y * S} r="6.5" fill={k === "y" ? "url(#snY)" : "url(#snA)"} stroke={k === "a" ? "#9aa7c7" : "none"} strokeOpacity="0.6" />
      ))}
      <circle cx={42 + 3 * S} cy={13 + 2 * S} r="9.5" fill="none" stroke="#e5675f" strokeWidth="1.6" />
      <circle cx={42 + 3 * S} cy={13 + 3 * S} r="6" fill="none" stroke="#f2efe6" strokeWidth="1.4" strokeDasharray="3 2" />
    </svg>
  );
}
