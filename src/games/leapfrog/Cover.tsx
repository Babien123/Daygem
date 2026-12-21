/** Card art: a pale stone mid-hop over two dark ones. */
export function LeapfrogCover() {
  const S = 16;
  const cells: Array<[number, number, "y" | "a"]> = [
    [0, 0, "a"], [1, 0, "y"], [3, 0, "y"], [4, 0, "a"],
    [0, 1, "y"], [2, 1, "a"], [4, 1, "y"],
    [1, 2, "y"], [3, 2, "a"],
    [0, 3, "a"], [2, 3, "a"], [4, 3, "a"],
    [1, 4, "a"], [2, 4, "y"], [3, 4, "a"],
  ];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <defs>
        <radialGradient id="lfY" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fffdf6" /><stop offset="1" stopColor="#bdb59f" /></radialGradient>
        <radialGradient id="lfA" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#5b6479" /><stop offset="1" stopColor="#181b23" /></radialGradient>
      </defs>
      {Array.from({ length: 25 }, (_, i) => (
        <rect key={i} x={40 + (i % 5) * S} y={10 + Math.floor(i / 5) * S} width={S - 1.5} height={S - 1.5} rx="3" fill={(i + Math.floor(i / 5)) % 2 ? "#1e2129" : "#171920"} />
      ))}
      {cells.map(([x, y, k]) => (
        <circle key={`${x}${y}`} cx={40 + x * S + S / 2 - 0.75} cy={10 + y * S + S / 2 - 0.75} r="5.6" fill={k === "y" ? "url(#lfY)" : "url(#lfA)"} stroke={k === "a" ? "#9aa7c7" : "none"} strokeOpacity="0.6" />
      ))}
      <path d={`M${40 + 2 * S + 7} ${10 + 4 * S + 2} Q ${40 + 2 * S + 26} ${10 + 2.5 * S} ${40 + 2 * S + 7} ${10 + 0.5 * S + 6}`} fill="none" stroke="#9be3b4" strokeWidth="1.6" strokeDasharray="3 2.5" />
      <circle cx={40 + 2 * S + 7.25} cy={10 + 0 * S + 7.25} r="5" fill="none" stroke="#9be3b4" strokeWidth="1.4" />
    </svg>
  );
}
