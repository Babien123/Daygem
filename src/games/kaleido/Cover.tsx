const P = ["#a597ff", "#ffd36e", "#5fd4c4", "#f07f9c"] as const;
const PATHS = ["M0 0 L9.4 0 A9.4 9.4 0 0 1 0 9.4 Z", "M0 0 L10 0 L0 10 Z", "M4 0 L8.6 0 A8.6 8.6 0 0 1 0 8.6 L0 4 A4 4 0 0 0 4 0 Z"] as const;
// Top-left quadrant of a 6 × 6 mirrored board: [shape, corner, colour]; shape 0-2 index PATHS, 3 = dot.
const QUAD = [
  [0, 2, 0], [1, 0, 1], [2, 2, 2],
  [2, 1, 3], [3, 0, 0], [0, 3, 1],
  [1, 2, 2], [0, 0, 3], [0, 2, 0],
] as const;
const LR = [1, 0, 3, 2];
const UD = [3, 2, 1, 0];

/** Card art: a mirrored 6 × 6 tile pattern with one tile turned the wrong way, ringed. */
export function KaleidoCover() {
  const tiles: { r: number; c: number; shape: number; corner: number; color: number }[] = [];
  QUAD.forEach(([shape, corner, color], k) => {
    const r = Math.floor(k / 3);
    const c = k % 3;
    tiles.push({ r, c, shape, corner, color });
    tiles.push({ r, c: 5 - c, shape, corner: LR[corner]!, color });
    tiles.push({ r: 5 - r, c, shape, corner: UD[corner]!, color });
    tiles.push({ r: 5 - r, c: 5 - c, shape, corner: UD[LR[corner]!]!, color });
  });
  const odd = tiles.findIndex((t) => t.r === 4 && t.c === 5);
  tiles[odd] = { ...tiles[odd]!, corner: (tiles[odd]!.corner + 2) % 4 };
  const S = 13;
  const X = 80 - 3 * S;
  const Y = 50 - 3 * S;
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      <rect x={X - 4} y={Y - 4} width={6 * S + 8} height={6 * S + 8} rx="8" fill="#101016" stroke="#2c2b38" />
      {tiles.map((t, i) => (
        <g key={i} transform={`translate(${X + t.c * S + 0.6} ${Y + t.r * S + 0.6}) scale(${(S - 1.2) / 10})`}>
          <rect width="10" height="10" rx="1" fill="#1c1c25" />
          {t.shape === 3 ? (
            <circle cx="5" cy="5" r="2.9" fill={P[t.color]} />
          ) : (
            <path d={PATHS[t.shape]} fill={P[t.color]} transform={`rotate(${t.corner * 90} 5 5)`} />
          )}
        </g>
      ))}
      <rect x={X + 5 * S - 1.5} y={Y + 4 * S - 1.5} width={S + 3} height={S + 3} rx="3" fill="none" stroke="#5fe0a0" strokeWidth="1.6" />
    </svg>
  );
}
