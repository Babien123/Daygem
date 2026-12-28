/** Outlines of coloured fields on a square grid, drawn as pieces with round corners and a gap between them. */

const RIGHT = 0;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/**
 * SVG path round all squares of `id`, in units of one square. `gap` pulls it in from the neighbours,
 * `r` rounds its outer corners and `inner` the ones that turn inwards.
 */
export function regionPath(n: number, regions: readonly number[], id: number, gap: number, r: number, inner: number): string {
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && regions[y * n + x] === id;
  // Walk every edge with the field on its right hand: top edges go right, right edges go down, and so on.
  const edges = new Set<string>();
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (!inside(x, y)) continue;
      if (!inside(x, y - 1)) edges.add(`${x},${y},0`);
      if (!inside(x + 1, y)) edges.add(`${x + 1},${y},1`);
      if (!inside(x, y + 1)) edges.add(`${x + 1},${y + 1},2`);
      if (!inside(x - 1, y)) edges.add(`${x},${y + 1},3`);
    }
  const f = (v: number) => +v.toFixed(3);
  let out = "";
  while (edges.size) {
    const first = edges.values().next().value as string;
    const loop: { x: number; y: number; from: number; to: number }[] = [];
    let [x, y, d] = first.split(",").map(Number) as [number, number, number];
    const start = `${x},${y},${d}`;
    do {
      edges.delete(`${x},${y},${d}`);
      x += DIRS[d]![0];
      y += DIRS[d]![1];
      // Right first: two squares that only touch at a corner stay apart.
      const to = [1, 0, 3].map((t) => (d + t) % 4).find((t) => edges.has(`${x},${y},${t}`) || `${x},${y},${t}` === start) ?? RIGHT;
      if (to !== d) loop.push({ x, y, from: d, to });
      d = to;
    } while (`${x},${y},${d}` !== start);
    out += loop
      .map(({ x, y, from, to }, i) => {
        const [ax, ay] = DIRS[from]!;
        const [bx, by] = DIRS[to]!;
        const outer = (from + 1) % 4 === to;
        const k = outer ? r : inner;
        // Inward is a quarter turn to the right of the way you walk.
        const cx = x + gap * (-ay - by);
        const cy = y + gap * (ax + bx);
        return `${i ? "L" : "M"}${f(cx - ax * k)} ${f(cy - ay * k)}Q${f(cx)} ${f(cy)} ${f(cx + bx * k)} ${f(cy + by * k)}`;
      })
      .join("");
    out += "Z";
  }
  return out;
}

/** The thin lines between squares of the same field (of every field, or only of `only`). */
export function seams(n: number, regions: readonly number[], inset: number, only?: number): string {
  let out = "";
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const id = regions[y * n + x];
      if (only !== undefined && id !== only) continue;
      if (x + 1 < n && regions[y * n + x + 1] === id) out += `M${x + 1} ${y + inset}v${1 - 2 * inset}`;
      if (y + 1 < n && regions[(y + 1) * n + x] === id) out += `M${x + inset} ${y + 1}h${1 - 2 * inset}`;
    }
  return out;
}
