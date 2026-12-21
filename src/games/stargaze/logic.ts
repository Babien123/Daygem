import { createRng, type Rng } from "@/platform/rng";

/**
 * Stargaze: a constellation (4 to 6 stars) is shown on a card. The same stars, maybe turned a little,
 * are hidden in a field of random stars. From round 3 a decoy, the same shape with one star moved, is
 * hidden too. Tap the real one: anywhere within its reach counts.
 */

export const ROUNDS = 7;
export const FIELD = 100;
const STAR_GAP = 4.4;
const MAGS = [0.55, 0.8, 1.15] as const;

export interface Star {
  x: number;
  y: number;
  /** 0..2: faint, medium, bright */
  mag: number;
  /** Twinkle phase, decoration only. */
  tw: number;
}

export interface Sky {
  index: number;
  /** The constellation as drawn on the card, centred on 0,0. */
  shape: Star[];
  lines: [number, number][];
  stars: Star[];
  /** Indices into `stars` of the real constellation and of the decoy (empty when none). */
  real: number[];
  decoy: number[];
  /** Centre and reach of the real constellation in the field: a tap within reach is a find. */
  cx: number;
  cy: number;
  reach: number;
  rotation: number;
  timeMs: number;
}

const FIELD_STARS = [34, 42, 52, 60, 68, 76, 84] as const;
const SHAPE_STARS = [4, 4, 5, 5, 5, 6, 6] as const;
const ROTATE = [0, 0, 25, 40, 55, 70, 80] as const;

const r2 = (v: number) => Math.round(v * 100) / 100;

function makeShape(rng: Rng, n: number): Star[] {
  for (;;) {
    const pts: Star[] = [];
    let guard = 0;
    while (pts.length < n && guard++ < 400) {
      const a = rng.range(0, Math.PI * 2);
      const d = rng.range(3, 11);
      const p = { x: Math.cos(a) * d, y: Math.sin(a) * d, mag: rng.int(0, 2), tw: 0 };
      if (pts.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= 5.2)) pts.push(p);
    }
    if (pts.length < n) continue;
    // Centre it.
    const mx = pts.reduce((t, p) => t + p.x, 0) / n;
    const my = pts.reduce((t, p) => t + p.y, 0) / n;
    // At least one bright star, so it has a recognisable anchor.
    if (!pts.some((p) => p.mag === 2)) pts[0]!.mag = 2;
    return pts.map((p) => ({ ...p, x: r2(p.x - mx), y: r2(p.y - my) }));
  }
}

/** Greedy chain: start at the brightest star, always step to the nearest unvisited one. */
function chain(shape: readonly Star[]): [number, number][] {
  const n = shape.length;
  let cur = shape.findIndex((p) => p.mag === 2);
  const seen = new Set([cur]);
  const lines: [number, number][] = [];
  while (seen.size < n) {
    let best = -1;
    let bd = Infinity;
    for (let j = 0; j < n; j++) {
      if (seen.has(j)) continue;
      const d = Math.hypot(shape[j]!.x - shape[cur]!.x, shape[j]!.y - shape[cur]!.y);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    lines.push([cur, best]);
    seen.add(best);
    cur = best;
  }
  return lines;
}

const place = (shape: readonly Star[], cx: number, cy: number, deg: number): Star[] => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return shape.map((p) => ({ ...p, x: r2(cx + p.x * c - p.y * s), y: r2(cy + p.x * s + p.y * c) }));
};

const inside = (pts: readonly Star[], m = 3) => pts.every((p) => p.x >= m && p.x <= FIELD - m && p.y >= m && p.y <= FIELD - m);
const clear = (p: Star, others: readonly Star[], gap = STAR_GAP) => others.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= gap);

export function createSkies(seed: string): Sky[] {
  const rng = createRng(`stargaze:${seed}`);
  return Array.from({ length: ROUNDS }, (_, index) => {
    const shape = makeShape(rng, SHAPE_STARS[index]!);
    const lines = chain(shape);
    const reachR = Math.max(...shape.map((p) => Math.hypot(p.x, p.y)));
    const maxRot = ROTATE[index]!;
    const rotation = maxRot ? Math.round(rng.range(maxRot * 0.5, maxRot) * (rng.next() < 0.5 ? -1 : 1)) : 0;

    let real: Star[] = [];
    let cx = 50;
    let cy = 50;
    for (let k = 0; k < 200; k++) {
      cx = r2(rng.range(14, 86));
      cy = r2(rng.range(14, 86));
      real = place(shape, cx, cy, rotation);
      if (inside(real)) break;
    }

    let decoyStars: Star[] = [];
    if (index >= 2) {
      for (let k = 0; k < 300; k++) {
        const dx = rng.range(14, 86);
        const dy = rng.range(14, 86);
        if (Math.hypot(dx - cx, dy - cy) < 2 * reachR + 12) continue;
        // Same shape, one star pushed well out of place.
        const moved = shape.map((p) => ({ ...p }));
        const j = rng.int(0, moved.length - 1);
        const a = rng.range(0, Math.PI * 2);
        moved[j]!.x = r2(moved[j]!.x + Math.cos(a) * 6);
        moved[j]!.y = r2(moved[j]!.y + Math.sin(a) * 6);
        const d = place(moved, dx, dy, rotation + Math.round(rng.range(-15, 15)));
        if (inside(d) && d.every((p, i) => clear(p, d.filter((_, q) => q !== i), 4.6))) {
          decoyStars = d;
          break;
        }
      }
    }

    const stars: Star[] = [...real, ...decoyStars];
    const target = FIELD_STARS[index]! + stars.length;
    let guard = 0;
    while (stars.length < target && guard++ < 6000) {
      const p: Star = { x: r2(rng.range(2, FIELD - 2)), y: r2(rng.range(2, FIELD - 2)), mag: rng.pick([0, 0, 0, 1, 1, 2]), tw: 0 };
      // Keep filler stars out of the real constellation's own area, so its shape stays exact.
      if (Math.hypot(p.x - cx, p.y - cy) < reachR + 2.5) continue;
      if (clear(p, stars)) stars.push(p);
    }
    // Shuffle so the DOM order says nothing.
    const order = rng.shuffle([...stars.keys()]);
    const shuffled = order.map((i) => ({ ...stars[i]!, tw: r2(rng.range(0, 4)) }));
    const where = (i: number) => order.indexOf(i);
    return {
      index,
      shape,
      lines,
      stars: shuffled,
      real: real.map((_, i) => where(i)),
      decoy: decoyStars.map((_, i) => where(real.length + i)),
      cx,
      cy,
      reach: r2(reachR + 4),
      rotation,
      timeMs: 12_000 + index * 1500,
    };
  });
}

export const starRadius = (mag: number) => MAGS[mag] ?? MAGS[0];

/** Is a tap at (x, y) in field units a find? */
export const isFind = (sky: Pick<Sky, "cx" | "cy" | "reach">, x: number, y: number) => Math.hypot(x - sky.cx, y - sky.cy) <= sky.reach;
