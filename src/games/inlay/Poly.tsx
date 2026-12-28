import { HUES, type HueId, paint } from "@/components/play/palette";
import c from "./Poly.module.css";

/**
 * The flat blocks of the spatial games (Inlay, Turn, Reflect): squares cut in one piece, thick and glossy, with a
 * soft pad on every square so they are easy to count. One square is one unit of the drawing.
 */

type Cell = readonly [number, number];

/** The outline of a shape made of whole squares: soft corners, `gap` inside its true edge (outside when negative). */
export function outline(cells: readonly Cell[], gap = 0.04, r = 0.2): string {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`));
  // Every side without a neighbour, walked clockwise: the corner it starts in -> the way it goes.
  const sides = new Map<string, Cell[]>();
  const add = (x: number, y: number, d: Cell) => sides.set(`${x},${y}`, [...(sides.get(`${x},${y}`) ?? []), d]);
  for (const [x, y] of cells) {
    if (!has.has(`${x},${y - 1}`)) add(x, y, [1, 0]);
    if (!has.has(`${x + 1},${y}`)) add(x + 1, y, [0, 1]);
    if (!has.has(`${x},${y + 1}`)) add(x + 1, y + 1, [-1, 0]);
    if (!has.has(`${x - 1},${y}`)) add(x, y + 1, [0, -1]);
  }
  const n = (v: number) => Math.round(v * 1000) / 1000;
  let path = "";
  for (const [corner, ways] of sides) {
    while (ways.length) {
      const [sx, sy] = corner.split(",").map(Number) as [number, number];
      const loop: { x: number; y: number; d: Cell }[] = [];
      let [x, y, d] = [sx, sy, ways[0]!];
      for (;;) {
        const next = sides.get(`${x},${y}`)!;
        // Where two squares only touch at a corner there are two ways on. Turning right keeps them apart.
        let i = loop.length ? next.findIndex((q) => q[0] === -d[1] && q[1] === d[0]) : 0;
        if (i < 0) {
          if (!next.length || (x === sx && y === sy)) break;
          i = 0;
        }
        d = next.splice(i, 1)[0]!;
        loop.push({ x, y, d });
        x += d[0];
        y += d[1];
      }
      const corners = loop.map((e, i) => ({ ...e, a: loop[(i + loop.length - 1) % loop.length]!.d })).filter(({ a, d: b }) => a[0] !== b[0] || a[1] !== b[1]);
      path += corners
        .map(({ x: cx, y: cy, a, d: b }, i) => {
          // Inward is to the right of the way we walk.
          const px = cx - gap * (a[1] + b[1]);
          const py = cy + gap * (a[0] + b[0]);
          return `${i ? "L" : "M"}${n(px - a[0] * r)} ${n(py - a[1] * r)}Q${n(px)} ${n(py)} ${n(px + b[0] * r)} ${n(py + b[1] * r)}`;
        })
        .join("");
      path += "Z";
    }
  }
  return path;
}

/** The shading of every hue in use, once per page. It draws nothing itself. */
export function PolyPaint({ hues }: { hues: readonly HueId[] }) {
  return (
    <svg width="0" height="0" className={c.paint} aria-hidden>
      <defs>
        {hues.map((h) => (
          <linearGradient key={h} id={`poly-${h}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={HUES[h].a} />
            <stop offset="1" stopColor={HUES[h].b} />
          </linearGradient>
        ))}
        <linearGradient id="poly-pad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.06" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** One block. It needs a <PolyPaint> with its hue somewhere on the page. `flat` leaves out its thickness. */
export function Poly({ cells, hue, ox = 0, oy = 0, flat, className }: { cells: readonly Cell[]; hue: HueId; ox?: number; oy?: number; flat?: boolean; className?: string }) {
  const d = outline(cells);
  return (
    <g style={paint(hue)} transform={ox || oy ? `translate(${ox} ${oy})` : undefined} className={className}>
      {!flat && <path d={d} transform="translate(0 0.13)" className={c.side} />}
      <path d={d} fill={`url(#poly-${hue})`} className={c.face} />
      {cells.map(([x, y]) => (
        <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
          <rect x="0.17" y="0.16" width="0.66" height="0.66" rx="0.19" fill="url(#poly-pad)" />
          <path d="M0.3 0.27H0.7" className={c.glint} />
        </g>
      ))}
    </g>
  );
}
