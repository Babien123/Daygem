/** Card art: a little warehouse, a mover, a crate next to its glowing pad. */
export function HaulCover() {
  // 6×4 room: # wall, . floor, o pad, c crate, p player, C crate on pad.
  const grid = ["######", "#..C.#", "#p.co#", "######"];
  const X0 = 23;
  const Y0 = 10;
  const S = 19;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect width="160" height="100" fill="#0e0d10" />
      {grid.map((row, r) =>
        [...row].map((ch, c) => {
          const x = X0 + c * S;
          const y = Y0 + r * S;
          return (
            <g key={`${r}-${c}`}>
              <rect x={x + 0.5} y={y + 0.5} width={S - 1} height={S - 1} rx="3" fill={ch === "#" ? "#2a2830" : "#18171c"} />
              {(ch === "o" || ch === "C") && <rect x={x + 4} y={y + 4} width={S - 8} height={S - 8} rx="3" fill="none" stroke="#7fc4a6" strokeWidth="1.6" strokeDasharray="3 2" />}
              {(ch === "c" || ch === "C") && (
                <g>
                  <rect x={x + 2.5} y={y + 2.5} width={S - 5} height={S - 5} rx="2.5" fill={ch === "C" ? "#4f9c7c" : "#c08a4a"} stroke={ch === "C" ? "#9fe0c2" : "#e8b77a"} strokeWidth="1" />
                  <path d={`M${x + 4} ${y + 4} L${x + S - 4} ${y + S - 4} M${x + S - 4} ${y + 4} L${x + 4} ${y + S - 4}`} stroke={ch === "C" ? "#2f6b52" : "#8a5d2c"} strokeWidth="1.4" />
                </g>
              )}
              {ch === "p" && (
                <g>
                  <circle cx={x + S / 2} cy={y + S / 2} r="6.5" fill="#b9a6ff" />
                  <circle cx={x + S / 2 + 2} cy={y + S / 2 - 1.5} r="1.4" fill="#1b1530" />
                </g>
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}
