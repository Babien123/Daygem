import { PALETTES } from "./logic";

/** One quilt tile: k × k rounded squares. */
export function Quilt({ cells, k, palette }: { cells: number[]; k: number; palette: number }) {
  const pal = PALETTES[palette]!;
  const g = 100 / k;
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      {cells.map((c, i) => (
        <rect key={i} x={(i % k) * g + 3} y={Math.floor(i / k) * g + 3} width={g - 6} height={g - 6} rx={g * 0.18} fill={pal[c]} />
      ))}
    </svg>
  );
}
