import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import type { SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/**
 * Fulcrum: find the balance point by eye.
 *  - "bar" rounds: discs sit on a weightless bar. Each disc weighs as much as its area. Tap where
 *    the bar balances; error is the distance along the bar as a % of its length.
 *  - shape rounds: a flat cut-out. Tap its centre of mass (it can lie outside the shape). On the
 *    reveal it hangs from a pin where you tapped and swings until the true point is under the pin.
 *    Error is the distance as a % of the shape's size (square root of its area).
 */

export const ROUNDS = 10;
export const ROUND_MS = 12_000;
export const VIEW_W = 120;
export const VIEW_H = 100;
export const BAR_Y = 62;
export const BAR_X0 = 12;
export const BAR_X1 = 108;

export type Pt = [number, number];
export type ShapeKind = "triangle" | "ell" | "lolly" | "blob" | "crescent" | "horseshoe" | "chevron" | "tee";

export interface Disc {
  x: number;
  r: number;
}

export type Round =
  | { index: number; type: "bar"; discs: Disc[]; balance: number }
  | { index: number; type: "shape"; kind: ShapeKind; poly: Pt[]; centroid: Pt; size: number };

const PLAN: readonly ("bar" | ShapeKind)[] = ["bar", "triangle", "ell", "bar", "lolly", "blob", "crescent", "bar", "chevron", "horseshoe"];
const SWAP: readonly ShapeKind[] = ["tee", "blob", "chevron"];

const r2 = (v: number) => Math.round(v * 100) / 100;

export function polyArea(p: readonly Pt[]): number {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i]!;
    const [x2, y2] = p[(i + 1) % p.length]!;
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

export function polyCentroid(p: readonly Pt[]): Pt {
  let cx = 0;
  let cy = 0;
  const a = polyArea(p);
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i]!;
    const [x2, y2] = p[(i + 1) % p.length]!;
    const f = x1 * y2 - x2 * y1;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  return [cx / (6 * a), cy / (6 * a)];
}

export function inside(p: readonly Pt[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i]!;
    const [xj, yj] = p[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

function rawShape(kind: ShapeKind, rng: Rng): Pt[] {
  switch (kind) {
    case "triangle": {
      // Scalene and clearly lopsided, so the middle of the box isn't the answer.
      for (;;) {
        const p: Pt[] = [
          [0, 0],
          [rng.range(55, 80), rng.range(-6, 10)],
          [rng.range(-12, 70), rng.range(40, 60)],
        ];
        const xs = p.map((q) => q[0]);
        const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
        if (Math.abs(polyCentroid(p)[0] - mid) > 6) return p;
      }
    }
    case "ell": {
      const w = rng.range(50, 66);
      const h = rng.range(48, 62);
      const tx = rng.range(12, 20);
      const ty = rng.range(12, 20);
      return [[0, 0], [tx, 0], [tx, h - ty], [w, h - ty], [w, h], [0, h]];
    }
    case "tee": {
      const w = rng.range(56, 70);
      const h = rng.range(48, 60);
      const t = rng.range(11, 16);
      const s = rng.range(10, 16);
      const off = rng.range(-12, 12);
      const a = w / 2 + off - s / 2;
      return [[0, 0], [w, 0], [w, t], [a + s, t], [a + s, h], [a, h], [a, t], [0, t]];
    }
    case "lolly": {
      // A disc with a stick: the stick pulls less than you think.
      const R = rng.range(15, 20);
      const len = rng.range(38, 52);
      const w = rng.range(4, 7);
      const da = Math.asin(w / 2 / R);
      const pts = arc(0, 0, R, da, Math.PI * 2 - da, 40);
      const x0 = Math.cos(da) * R;
      return [...pts, [x0, -w / 2], [R + len, -w / 2], [R + len, w / 2], [x0, w / 2]];
    }
    case "blob": {
      const n = 28;
      const h = [1, 2, 3].map((k) => ({ a: rng.range(0.08, 0.28) / k ** 0.4, ph: rng.range(0, Math.PI * 2) }));
      const lean = rng.range(0.2, 0.45);
      const pts: Pt[] = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        let r = 30 * (1 + lean * Math.cos(t));
        h.forEach(({ a, ph }, k) => (r *= 1 + a * Math.sin((k + 2) * t + ph)));
        pts.push([Math.cos(t) * r, Math.sin(t) * r]);
      }
      return pts;
    }
    case "crescent": {
      const R = 32;
      const r = rng.range(27, 30);
      const d = rng.range(7, 10);
      const x = (d * d + R * R - r * r) / (2 * d);
      const y = Math.sqrt(Math.max(0, R * R - x * x));
      const al = Math.atan2(y, x);
      const be = Math.atan2(y, x - d);
      return [...arc(0, 0, R, al, Math.PI * 2 - al, 40), ...arc(d, 0, r, Math.PI * 2 - be, be, 30).slice(1, -1)];
    }
    case "horseshoe": {
      const R = rng.range(28, 34);
      const t = rng.range(9, 13);
      const gap = rng.range(0.5, 1.1);
      const outer = arc(0, 0, R, gap / 2, Math.PI * 2 - gap / 2, 40);
      const inner = arc(0, 0, R - t, Math.PI * 2 - gap / 2, gap / 2, 34);
      return [...outer, ...inner];
    }
    case "chevron": {
      const w = rng.range(55, 70);
      const h = rng.range(44, 56);
      const t = rng.range(11, 16);
      const tip = rng.range(-8, 8);
      return [[0, 0], [t * 1.2, 0], [w / 2 + tip, h - t * 1.6], [w - t * 1.2, 0], [w, 0], [w / 2 + tip, h]];
    }
  }
}

/** Rotate, scale to a fair size and centre in the board. Returns a counter-clockwise-agnostic polygon. */
function place(pts: Pt[], rng: Rng): Pt[] {
  const a = rng.range(0, Math.PI * 2);
  const flip = rng.next() < 0.5 ? -1 : 1;
  const rot = pts.map(([x, y]): Pt => [(x * Math.cos(a) - y * Math.sin(a)) * flip, x * Math.sin(a) + y * Math.cos(a)]);
  const xs = rot.map((p) => p[0]);
  const ys = rot.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(84 / (x1 - x0), 72 / (y1 - y0));
  const ox = VIEW_W / 2 - ((x0 + x1) / 2) * k;
  const oy = VIEW_H / 2 - ((y0 + y1) / 2) * k;
  return rot.map(([x, y]): Pt => [r2(x * k + ox), r2(y * k + oy)]);
}

function makeBar(n: number, rng: Rng): Disc[] {
  for (let tries = 0; ; tries++) {
    const discs: Disc[] = [];
    const xs = rng.shuffle([18, 30, 42, 54, 66, 78, 90, 102]).slice(0, n).sort((a, b) => a - b);
    for (const x of xs) discs.push({ x: r2(x + rng.range(-3, 3)), r: r2(rng.range(2.5, 9)) });
    // Discs mustn't touch each other.
    const ok = discs.every((d, i) => i === 0 || d.x - discs[i - 1]!.x > d.r + discs[i - 1]!.r + 1.5);
    const b = barBalance(discs);
    if ((ok && Math.abs(b - VIEW_W / 2) > 6 && b > BAR_X0 + 12 && b < BAR_X1 - 12) || tries > 60) return discs;
  }
}

export function barBalance(discs: readonly Disc[]): number {
  let m = 0;
  let mx = 0;
  for (const d of discs) {
    m += d.r * d.r;
    mx += d.r * d.r * d.x;
  }
  return m > 0 ? mx / m : VIEW_W / 2;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`fulcrum:${seed}`);
  const plan = [...PLAN];
  // One of the middle shapes is swapped for variety, so no two days feel the same.
  plan[5] = rng.pick(SWAP);
  let bars = 0;
  return plan.map((k, index): Round => {
    if (k === "bar") {
      const discs = makeBar(2 + bars++, rng);
      return { index, type: "bar", discs, balance: r2(barBalance(discs)) };
    }
    const poly = place(rawShape(k, rng), rng);
    const c = polyCentroid(poly);
    return { index, type: "shape", kind: k, poly, centroid: [r2(c[0]), r2(c[1])], size: r2(Math.sqrt(Math.abs(polyArea(poly)))) };
  });
}

/**
 * How the shape hangs from a pin at (px, py): the rotation (degrees) that puts the centre of mass
 * straight below the pin, plus a scale and shift that keep the swung shape on the board.
 */
export function hang(poly: readonly Pt[], c: Pt, px: number, py: number) {
  const vx = c[0] - px;
  const vy = c[1] - py;
  let th = Math.hypot(vx, vy) < 0.3 ? 0 : Math.PI / 2 - Math.atan2(vy, vx);
  while (th > Math.PI) th -= Math.PI * 2;
  while (th <= -Math.PI) th += Math.PI * 2;
  const cos = Math.cos(th);
  const sin = Math.sin(th);
  const rot = poly.map(([x, y]): Pt => [px + (x - px) * cos - (y - py) * sin, py + (x - px) * sin + (y - py) * cos]);
  const xs = [px, ...rot.map((p) => p[0])];
  const ys = [py - 6, ...rot.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(1, 108 / (x1 - x0), 88 / (y1 - y0));
  const bx = (x0 + x1) / 2;
  const by = (y0 + y1) / 2;
  // Keep the pin where it is if the swung shape already fits; otherwise centre it.
  const fits = scale === 1 && x0 >= 4 && x1 <= VIEW_W - 4 && y0 >= 4 && y1 <= VIEW_H - 4;
  const tx = fits ? 0 : VIEW_W / 2 - (px + scale * (bx - px));
  const ty = fits ? 0 : VIEW_H / 2 - (py + scale * (by - py));
  return { deg: (th * 180) / Math.PI, scale, tx, ty };
}

/** Bar tilt on the reveal, in degrees: right side down when the balance point is right of the pivot. */
export function barTilt(balance: number, pivot: number): number {
  const e = (balance - pivot) / (BAR_X1 - BAR_X0);
  return Math.max(-16, Math.min(16, e * 160));
}

const BAR_CURVE: AccuracyCurve = { perfect: 1, zero: 13 };
const SHAPE_CURVE: AccuracyCurve = { perfect: 3, zero: 36 };
export const SPEED: SpeedCurve = { max: 60, windowMs: 9000, fastestMs: 1200, power: 1.5 };

export interface Mark extends Judged {
  /** where you tapped (null = time ran out) */
  at: Pt | null;
  /** error in % (bar: of its length, signed, + = too far right; shape: of its size) */
  off: number;
}

export function scoreMark(r: Round, at: Pt | null, ms: number, streak: number): Mark {
  if (at === null) return { ...judge(Infinity, r.type === "bar" ? BAR_CURVE : SHAPE_CURVE, { streak }), at, off: 0 };
  if (r.type === "bar") {
    const off = ((at[0] - r.balance) / (BAR_X1 - BAR_X0)) * 100;
    return { ...judge(off, BAR_CURVE, { streak, ms, speed: SPEED }), at, off: r2(off) };
  }
  const off = (Math.hypot(at[0] - r.centroid[0], at[1] - r.centroid[1]) / r.size) * 100;
  return { ...judge(off, SHAPE_CURVE, { streak, ms, speed: SPEED }), at, off: r2(off) };
}
