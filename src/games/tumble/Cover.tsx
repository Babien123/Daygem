/** Card art: a well of letter tiles, one word traced, a letter falling in. */
export function TumbleCover() {
  const cols = [
    ["E", "S", "O"],
    ["L", "T"],
    ["O", "N", "A", "I"],
    ["E", "R"],
    ["U", "D", "A"],
  ];
  const path: [number, number][] = [
    [0, 1],
    [1, 1],
    [2, 2],
    [3, 1],
  ];
  const x = (c: number) => 34 + c * 23;
  const y = (r: number) => 86 - r * 19;
  const sel = new Set(path.map(([c, r]) => `${c},${r}`));
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x="20" y="8" width="120" height="90" rx="8" fill="#16181a" stroke="#a8cf6e" strokeOpacity="0.25" />
      <polyline points={path.map(([c, r]) => `${x(c)},${y(r)}`).join(" ")} fill="none" stroke="#5bd99a" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {cols.map((col, c) =>
        col.map((ch, r) => {
          const on = sel.has(`${c},${r}`);
          return (
            <g key={`${c}-${r}`}>
              <rect x={x(c) - 9.5} y={y(r) - 8.5} width="19" height="17" rx="4" fill={on ? "#2f7a54" : "#262920"} stroke={on ? "#5bd99a" : "#a8cf6e"} strokeOpacity={on ? 0.9 : 0.35} />
              <text x={x(c)} y={y(r) + 4} textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="10.5" fill="#f2f0ea">
                {ch}
              </text>
            </g>
          );
        }),
      )}
      <g opacity="0.85">
        <line x1={x(1)} y1="12" x2={x(1)} y2="22" stroke="#a8cf6e" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="2 2" />
        <rect x={x(1) - 9.5} y="24" width="19" height="17" rx="4" fill="#262920" stroke="#a8cf6e" strokeOpacity="0.6" />
        <text x={x(1)} y="36" textAnchor="middle" fontFamily="ui-sans-serif, system-ui" fontWeight="800" fontSize="10.5" fill="#f2f0ea">
          M
        </text>
      </g>
    </svg>
  );
}
