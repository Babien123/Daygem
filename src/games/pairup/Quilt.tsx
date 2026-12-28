import toys from "@/games/pairs/toys.module.css";

/** The patches of each palette, in the same order as in logic.ts: the colour and the edge under it. They all stand out on a green tile. */
const GOLD = ["#ffc629", "#a85f02"], BLUE = ["#3d8bff", "#123c9e"], RED = ["#ff4a60", "#98103a"], CREAM = ["#fff1d0", "#b98a55"];
const PATCHES = [
  [GOLD, BLUE, RED],
  [["#3fdcff", "#0b78ac"], ["#9360ff", "#45209f"], GOLD],
  [RED, CREAM, BLUE],
  [BLUE, ["#ff8a1c", "#a34406"], CREAM],
];

/** Rounded squares as one path, so that a wall of twenty quilts stays light to draw. */
function squares(at: number[], k: number, top = 0, height = 1) {
  const g = 100 / k;
  const w = g * 0.86;
  const h = w * height;
  const r = Math.min(g * 0.2, h / 2);
  return at
    .map((i) => {
      const x = (i % k) * g + g * 0.07;
      const y = Math.floor(i / k) * g + g * (0.05 + top);
      return `M${(x + r).toFixed(1)} ${y.toFixed(1)}h${(w - 2 * r).toFixed(1)}q${r} 0 ${r} ${r}v${(h - 2 * r).toFixed(1)}q0 ${r} ${-r} ${r}h${(2 * r - w).toFixed(1)}q${-r} 0 ${-r} ${-r}v${(2 * r - h).toFixed(1)}q0 ${-r} ${r} ${-r}z`;
    })
    .join("");
}

/** One quilt tile: k x k padded patches. Where there is none, a hole in the tile. */
export function Quilt({ cells, k, palette }: { cells: number[]; k: number; palette: number }) {
  const at = (c: number) => cells.flatMap((x, i) => (x === c ? [i] : []));
  const sewn = cells.flatMap((x, i) => (x ? [i] : []));
  return (
    <svg viewBox="0 0 100 100" className={toys.keeps} aria-hidden>
      <path d={squares(at(0), k, 0.02)} fill="var(--lo)" opacity="0.56" />
      {PATCHES[palette]!.map(([paint, edge], c) => (
        <g key={paint}>
          <path d={squares(at(c + 1), k, 0.075)} fill={edge} />
          <path d={squares(at(c + 1), k)} fill={paint} />
        </g>
      ))}
      <path d={squares(sewn, k, 0.03, 0.4)} fill="#fff" opacity="0.3" />
    </svg>
  );
}
