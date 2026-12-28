/*
 * The board as you see it: a slab of grass from the front and a little above, like on the cover. Everything on it
 * follows from one bit of perspective, so it can take any shape the screen has room for.
 */

/** The far edge is this wide against the near one. */
const FAR = 0.7;
/** How far back each row of holes is. 0 is the near edge, 1 the far one. */
const ROWS = [0.8, 0.47, 0.13];
/** The outer columns, as a part of half the slab's width. */
const SIDE = 0.63;
const STRIPES = 10;

export interface Hole {
  /** the middle of the hole, px from the slab's own top left corner */
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** the part of the slab that belongs to it: what a finger can hit */
  cell: { left: number; top: number; width: number; height: number };
}

const n = (v: number) => Math.round(v * 10) / 10;

export function layOut(w: number, h: number) {
  const edge = Math.max(16, h * 0.05);
  // Air above it, for the far gems to rise into.
  const top = Math.min(h * 0.19, w * 0.22);
  const near = h - edge - 8;
  const half = w / 2;
  const horizon = (top - FAR * near) / (1 - FAR);
  const at = (z: number) => {
    const s = 1 / (1 + z * (1 / FAR - 1));
    return { s, y: horizon + (near - horizon) * s };
  };
  const rows = ROWS.map(at);
  const gap = (rows[2]!.y - rows[0]!.y) / 2;
  const r = Math.min(half * 0.28, gap * 0.5);
  const flat = Math.min(0.46, Math.max(0.3, (gap / (SIDE * half)) * 0.36));

  // A row's cells reach from just under the holes behind it to just under its own.
  const cuts = [0, ...rows.slice(0, 2).map((row, i) => row.y + (rows[i + 1]!.y - row.y) * 0.36), near];
  const holes: Hole[] = rows.flatMap(({ s, y }, i) => {
    const step = SIDE * half * s;
    const outer = half * s - step * 0.5;
    return [-1, 0, 1].map((k) => {
      const width = k === 0 ? step : outer;
      const left = k === 0 ? half - step / 2 : k < 0 ? half - half * s : half + step / 2;
      return { x: half + k * step, y, rx: r * s, ry: r * s * flat, cell: { left, top: cuts[i]!, width, height: cuts[i + 1]! - cuts[i]! } };
    });
  });

  const c = 18;
  const a = half * FAR;
  // The far corners are round; the near ones only a little, where the thick edge begins.
  const face = `M${n(half - a + c)},${n(top)} H${n(half + a - c)} Q${n(half + a)},${n(top)} ${n(half + a + c * 0.36)},${n(top + c)} L${n(w - 2)},${n(near - 8)} Q${n(w)},${n(near)} ${n(w - 10)},${n(near)} H10 Q0,${n(near)} 2,${n(near - 8)} L${n(half - a - c * 0.36)},${n(top + c)} Q${n(half - a)},${n(top)} ${n(half - a + c)},${n(top)}Z`;
  const front = `M0.6,${n(near - 4)} H${n(w - 0.6)} V${n(near + edge - 10)} Q${n(w)},${n(near + edge)} ${n(w - 12)},${n(near + edge)} H12 Q0,${n(near + edge)} 0.6,${n(near + edge - 10)}Z`;
  const stripes = Array.from({ length: STRIPES / 2 }, (_, i) => {
    const from = -1 + (4 * i) / STRIPES;
    const to = from + 2 / STRIPES;
    return `M${n(half + from * a)},${n(top)} L${n(half + to * a)},${n(top)} L${n(half + to * half)},${n(near)} L${n(half + from * half)},${n(near)}Z`;
  }).join(" ");
  const rim = `M${n(half - a - c * 0.2)},${n(top + c * 0.8)} Q${n(half - a + 1)},${n(top + 1.2)} ${n(half - a + c)},${n(top + 1.2)} H${n(half + a - c)} Q${n(half + a - 1)},${n(top + 1.2)} ${n(half + a + c * 0.2)},${n(top + c * 0.8)}`;
  return { holes, face, front, stripes, rim, near, edge, top };
}
