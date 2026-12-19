import { PALETTES } from "./logic";

const TILES = [
  [1, 0, 2, 0, 1, 1, 2, 0, 1],
  [1, 0, 2, 0, 1, 2, 2, 0, 1],
  [1, 0, 2, 0, 1, 1, 2, 0, 1],
  [2, 0, 1, 1, 1, 0, 1, 0, 2],
  [1, 0, 2, 0, 1, 1, 2, 1, 1],
  [1, 2, 2, 0, 1, 1, 2, 0, 1],
];

/** Card art: six quilt tiles, the twins ringed. */
export function PairUpCover() {
  const pal = PALETTES[0];
  return (
    <svg viewBox="0 0 160 100" aria-hidden style={{ width: "100%", height: "100%" }}>
      {TILES.map((t, n) => {
        const x = 26 + (n % 3) * 38;
        const y = 12 + Math.floor(n / 3) * 40;
        const twin = n === 0 || n === 2;
        return (
          <g key={n} transform={`translate(${x} ${y})`}>
            <rect width="34" height="34" rx="6" fill="#121319" stroke={twin ? "#4fbf8b" : "#2a2b35"} strokeWidth={twin ? 2 : 1} />
            {t.map((c, i) => (
              <rect key={i} x={3 + (i % 3) * 9.6} y={3 + Math.floor(i / 3) * 9.6} width="8" height="8" rx="1.6" fill={pal[c]} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
