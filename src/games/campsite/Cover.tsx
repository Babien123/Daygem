/** Card art: a little field at dusk, trees with their tents and the row counts. */
export function CampsiteCover() {
  // 5×4 grid of squares: t = tree, a = tent, g = grass mark.
  const grid = ["ta.gt", "g..ga", "at...", "..ta."];
  const X0 = 38;
  const Y0 = 14;
  const S = 18;
  const tree = (x: number, y: number) => (
    <g>
      <rect x={x + 8} y={y + 12} width="2" height="4" fill="#7a5a3c" />
      <path d={`M${x + 9} ${y + 2} L${x + 14} ${y + 9} H${x + 12} L${x + 15.5} ${y + 13.5} H${x + 2.5} L${x + 6} ${y + 9} H${x + 4} Z`} fill="#4f9c6e" stroke="#7fd09c" strokeWidth="0.6" />
    </g>
  );
  const tent = (x: number, y: number) => (
    <g>
      <path d={`M${x + 9} ${y + 3} L${x + 16} ${y + 15} H${x + 2} Z`} fill="#f0b45f" />
      <path d={`M${x + 9} ${y + 3} L${x + 9} ${y + 15} H${x + 2} Z`} fill="#d08a3a" />
      <path d={`M${x + 9} ${y + 8.5} L${x + 11} ${y + 15} H${x + 7} Z`} fill="#3a2414" />
    </g>
  );
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect width="160" height="100" fill="#0e1311" />
      <circle cx="140" cy="16" r="6" fill="#f4ead0" opacity="0.85" />
      {grid.map((row, r) =>
        [...row].map((ch, c) => {
          const x = X0 + c * (S + 2);
          const y = Y0 + r * (S + 2);
          return (
            <g key={`${r}-${c}`}>
              <rect x={x} y={y} width={S} height={S} rx="3" fill={ch === "a" ? "#2c2618" : (r + c) % 2 ? "#19201c" : "#1c2420"} />
              {ch === "t" && tree(x, y)}
              {ch === "a" && tent(x, y)}
              {ch === "g" && <circle cx={x + 9} cy={y + 9} r="2.4" fill="#4d8a62" />}
            </g>
          );
        }),
      )}
      {[1, 1, 1, 1].map((v, r) => (
        <text key={r} x={X0 - 8} y={Y0 + r * (S + 2) + 13} textAnchor="middle" fontSize="10" fontWeight="800" fill={r === 0 ? "#7fc4a6" : "#a3a3ad"} fontFamily="system-ui, sans-serif">
          {v}
        </text>
      ))}
    </svg>
  );
}
