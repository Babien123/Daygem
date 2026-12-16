import type { RoundOutcome } from "@/platform/types";

/**
 * Freehand: draw a shape in one stroke and get an exact "% perfect".
 * A shape is a regular polygon with `sides` (0 = circle). We fit the best centre,
 * rotation and size, then measure how far the stroke strays from that ideal.
 */

export interface ShapeSpec {
  id: string;
  name: string;
  sides: number; // 0 = circle
}

export const SHAPES: ShapeSpec[] = [
  { id: "circle", name: "circle", sides: 0 },
  { id: "triangle", name: "triangle", sides: 3 },
  { id: "square", name: "square", sides: 4 },
  { id: "circle2", name: "circle (one more)", sides: 0 },
];

export type Pt = { x: number; y: number };

/** Evenly spaced points along the stroke, by arc length. */
export function resample(pts: readonly Pt[], n = 160): Pt[] {
  if (pts.length < 2) return [...pts];
  const seg: number[] = [0];
  for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
  const total = seg[seg.length - 1]!;
  if (total === 0) return [pts[0]!];
  const out: Pt[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const d = (total * k) / (n - 1);
    while (j < seg.length - 1 && seg[j]! < d) j++;
    const a = pts[j - 1]!;
    const b = pts[j]!;
    const span = seg[j]! - seg[j - 1]! || 1;
    const t = Math.min(1, Math.max(0, (d - seg[j - 1]!) / span));
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return out;
}

export function centroid(pts: readonly Pt[]): Pt {
  let x = 0;
  let y = 0;
  for (const p of pts) {
    x += p.x;
    y += p.y;
  }
  return { x: x / pts.length, y: y / pts.length };
}

/** Distance from centre in the shape's own "norm": circle = radius, polygon = distance to the edge line. */
function shapeDist(p: Pt, c: Pt, sides: number, rot: number): number {
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  if (sides === 0) return Math.hypot(dx, dy);
  let best = -Infinity;
  for (let i = 0; i < sides; i++) {
    const a = rot + (2 * Math.PI * i) / sides;
    best = Math.max(best, dx * Math.cos(a) + dy * Math.sin(a));
  }
  return best;
}

export interface Fit {
  centre: Pt;
  rotation: number;
  /** circle: radius; polygon: apothem (centre to edge midpoint) */
  size: number;
  /** relative deviation of each resampled point, signed (+ outside) */
  deviations: number[];
  /** 0..100 */
  percent: number;
  /** 0..100 fit ignoring validity (for the live readout while drawing) */
  raw: number;
  /** why the drawing doesn't count, if it doesn't */
  invalid: null | "too-small" | "not-closed" | "not-around";
}

/** Penalty per unit of mean relative error: 3% average wobble costs 15 points of "perfect". */
const ERROR_WEIGHT = 5;

function errorAt(pts: readonly Pt[], centre: Pt, sides: number, rot: number) {
  const d = pts.map((p) => shapeDist(p, centre, sides, rot));
  const mean = d.reduce((a, b) => a + b, 0) / d.length;
  const err = d.reduce((a, b) => a + Math.abs(b - mean), 0) / d.length / (mean || 1);
  return { d, mean, err };
}

export function evaluate(stroke: readonly Pt[], sides: number, minSize: number): Fit {
  const all = resample(stroke);
  // Drop the closing point so a closed loop doesn't count its start twice.
  const pts = all.length > 2 ? all.slice(0, -1) : all;
  let centre = centroid(pts);
  let rotation = 0;
  let best = errorAt(pts, centre, sides, 0);
  if (sides > 0) {
    const period = (2 * Math.PI) / sides;
    for (let k = 1; k < 90; k++) {
      const rot = (period * k) / 90;
      const e = errorAt(pts, centre, sides, rot);
      if (e.err < best.err) {
        best = e;
        rotation = rot;
      }
    }
  }
  // Refine centre (and rotation) by shrinking-step coordinate descent.
  let step = best.mean * 0.08;
  let rstep = sides > 0 ? Math.PI / sides / 45 : 0;
  for (let it = 0; it < 60 && step > best.mean * 0.0005; it++) {
    let improved = false;
    const tries: [number, number, number][] = [[step, 0, 0], [-step, 0, 0], [0, step, 0], [0, -step, 0]];
    if (rstep) tries.push([0, 0, rstep], [0, 0, -rstep]);
    for (const [dx, dy, dr] of tries) {
      const c = { x: centre.x + dx, y: centre.y + dy };
      const e = errorAt(pts, c, sides, rotation + dr);
      if (e.err < best.err) {
        best = e;
        centre = c;
        rotation += dr;
        improved = true;
      }
    }
    if (!improved) {
      step /= 2;
      rstep /= 2;
    }
  }
  const size = best.mean;
  const bestErr = best.err;
  const devs = best.d.map((v) => (v - size) / (size || 1));

  // Validity: big enough, ends near the start, and actually goes all the way around the centre.
  let invalid: Fit["invalid"] = null;
  const first = stroke[0];
  const last = stroke[stroke.length - 1];
  if (!first || !last || size < minSize) invalid = "too-small";
  else if (Math.hypot(last.x - first.x, last.y - first.y) > size * 0.6) invalid = "not-closed";
  else {
    let swept = 0;
    for (let i = 1; i < all.length; i++) {
      const a0 = Math.atan2(all[i - 1]!.y - centre.y, all[i - 1]!.x - centre.x);
      const a1 = Math.atan2(all[i]!.y - centre.y, all[i]!.x - centre.x);
      let da = a1 - a0;
      if (da > Math.PI) da -= 2 * Math.PI;
      if (da < -Math.PI) da += 2 * Math.PI;
      swept += da;
    }
    const nearest = Math.min(...pts.map((p) => Math.hypot(p.x - centre.x, p.y - centre.y)));
    if (Math.abs(swept) < Math.PI * 1.7 || nearest < size * 0.35) invalid = "not-around";
  }
  const raw = Math.round(Math.max(0, Math.min(100, 100 * (1 - bestErr * ERROR_WEIGHT))) * 10) / 10;
  return { centre, rotation, size, deviations: devs, percent: invalid ? 0 : raw, raw, invalid };
}

/** Outline of the ideal shape for the reveal. */
export function idealOutline(fit: Fit, sides: number): Pt[] {
  const { centre: c, rotation, size } = fit;
  if (sides === 0) {
    return Array.from({ length: 73 }, (_, i) => {
      const a = (2 * Math.PI * i) / 72;
      return { x: c.x + size * Math.cos(a), y: c.y + size * Math.sin(a) };
    });
  }
  const R = size / Math.cos(Math.PI / sides);
  return Array.from({ length: sides + 1 }, (_, i) => {
    const a = rotation + (2 * Math.PI * (i + 0.5)) / sides;
    return { x: c.x + R * Math.cos(a), y: c.y + R * Math.sin(a) };
  });
}

/*
 * Points: nothing below 50% (anyone can scribble that), then a steep curve so the
 * last few percent matter most. 90% ≈ 512, 95% ≈ 716, 99% ≈ 940.
 */
export function pointsFor(percent: number): number {
  if (percent <= 50) return 0;
  return Math.round(1000 * ((percent - 50) / 50) ** 1.5);
}

export interface Attempt extends RoundOutcome {
  percent: number;
}

export function scoreAttempt(fit: Fit): Attempt {
  return { percent: fit.percent, points: pointsFor(fit.percent), quality: fit.percent / 100 };
}
