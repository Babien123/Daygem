/** Card art: a dark room, three lamps throwing light along their lines, a numbered wall. */
const ROOM = ["..#...", "#..1#.", "..#...", ".#...#"];
const LAMPS = [
  [0, 1],
  [1, 2],
  [3, 3],
];
const W = 6;
const H = 4;
const wallAt = (r: number, c: number) => ROOM[r]![c] !== ".";
const lit = (r: number, c: number) =>
  LAMPS.some(([lr, lc]) => {
    if (lr === r) {
      const [a, b] = lc! < c ? [lc!, c] : [c, lc!];
      for (let x = a; x <= b; x++) if (wallAt(r, x)) return false;
      return true;
    }
    if (lc === c) {
      const [a, b] = lr! < r ? [lr!, r] : [r, lr!];
      for (let y = a; y <= b; y++) if (wallAt(y, c)) return false;
      return true;
    }
    return false;
  });

export function LamplightCover() {
  const X0 = 22;
  const Y0 = 10;
  const S = 18;
  const cells = [];
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W; c++) {
      const x = X0 + c * (S + 2);
      const y = Y0 + r * (S + 2);
      const ch = ROOM[r]![c]!;
      const wall = ch !== ".";
      const lamp = LAMPS.some(([lr, lc]) => lr === r && lc === c);
      cells.push(
        <g key={`${r}-${c}`}>
          <rect x={x} y={y} width={S} height={S} rx="3" fill={wall ? "#2b2a33" : lit(r, c) ? "#4a3a1c" : "#17161c"} />
          {ch !== "." && ch !== "#" && (
            <text x={x + S / 2} y={y + 13} textAnchor="middle" fontSize="11" fontWeight="800" fill="#7fc4a6" fontFamily="system-ui, sans-serif">
              {ch}
            </text>
          )}
          {lamp && (
            <g>
              <circle cx={x + S / 2} cy={y + S / 2} r="8" fill="#ffd77a" opacity="0.25" />
              <circle cx={x + S / 2} cy={y + S / 2} r="4.6" fill="#ffe7a8" />
            </g>
          )}
        </g>,
      );
    }
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect width="160" height="100" fill="#0d0c10" />
      {cells}
    </svg>
  );
}
