import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import type { SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/**
 * Midway: a line, a bend, an arc or a loop. Tap the point that is a given fraction of the way
 * along it, measured from the filled dot. Hold and slide to adjust, let go to lock in.
 * Error is the distance along the path, as a percentage of its length.
 */

export const ROUNDS = 10;
export const ROUND_MS = 10_000;
export const VIEW_W = 120;
export const VIEW_H = 100;

export type PathKind = "line" | "zigzag" | "arc" | "wave" | "loop";
export type Pt = [number, number];

export interface Round {
  index: number;
  kind: PathKind;
  pts: Pt[];
  /** target share of the length, 0..1 */
  frac: number;
  /** how the target is written: "⅔" or "62%" */
  label: string;
}

const FRACS: readonly [number, string][] = [
  [1 / 3, "⅓"],
  [2 / 3, "⅔"],
  [1 / 4, "¼"],
  [3 / 4, "¾"],
  [1 / 5, "⅕"],
  [2 / 5, "⅖"],
  [3 / 5, "⅗"],
  [3 / 8, "⅜"],
  [5 / 8, "⅝"],
];

const PLAN: readonly { kind: PathKind; percent: boolean }[] = [
  { kind: "line", percent: false },
  { kind: "line", percent: false },
  { kind: "line", percent: true },
  { kind: "zigzag", percent: false },
  { kind: "arc", percent: false },
  { kind: "line", percent: true },
  { kind: "wave", percent: true },
  { kind: "loop", percent: false },
  { kind: "zigzag", percent: true },
  { kind: "arc", percent: true },
];

function fit(pts: Pt[], margin = 12): Pt[] {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((VIEW_W - margin * 2) / Math.max(1, x1 - x0), (VIEW_H - margin * 2) / Math.max(1, y1 - y0), 1.4);
  const ox = (VIEW_W - (x1 - x0) * k) / 2 - x0 * k;
  const oy = (VIEW_H - (y1 - y0) * k) / 2 - y0 * k;
  return pts.map(([x, y]) => [Math.round((x * k + ox) * 100) / 100, Math.round((y * k + oy) * 100) / 100]);
}

function makePath(kind: PathKind, rng: Rng): Pt[] {
  if (kind === "line") {
    const a = rng.range(0, Math.PI * 2);
    const len = rng.range(70, 100);
    const p: Pt[] = [[0, 0], [Math.cos(a) * len, Math.sin(a) * len]];
    return fit(p, rng.range(10, 22));
  }
  if (kind === "zigzag") {
    // Three or four legs of clearly different lengths, so counting legs doesn't help.
    const n = rng.int(3, 4);
    const pts: Pt[] = [[0, 0]];
    let a = rng.range(0, Math.PI * 2);
    for (let i = 0; i < n; i++) {
      const len = rng.range(18, 52);
      a += (rng.next() < 0.5 ? 1 : -1) * rng.range(1.6, 2.4);
      const [x, y] = pts[pts.length - 1]!;
      pts.push([x + Math.cos(a) * len, y + Math.sin(a) * len]);
    }
    return fit(pts);
  }
  if (kind === "arc" || kind === "loop") {
    const sweep = kind === "loop" ? Math.PI * 2 - 0.08 : rng.range(Math.PI * 0.9, Math.PI * 1.6);
    const start = rng.range(0, Math.PI * 2);
    const dir = rng.next() < 0.5 ? 1 : -1;
    const pts: Pt[] = [];
    for (let i = 0; i <= 96; i++) {
      const t = start + dir * sweep * (i / 96);
      pts.push([Math.cos(t) * 40, Math.sin(t) * 40]);
    }
    return fit(pts, 14);
  }
  // wave: the wiggle grows (or shrinks) along the way, so half the length isn't half the width
  const grow = rng.next() < 0.5;
  const cycles = rng.range(1.6, 2.6);
  const amp = rng.range(14, 20);
  const pts: Pt[] = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const a = amp * (grow ? 0.15 + 0.85 * t : 1 - 0.85 * t);
    pts.push([t * 96, Math.sin(t * cycles * Math.PI * 2) * a]);
  }
  return fit(pts, 10);
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`midway:${seed}`);
  const fracs = rng.shuffle(FRACS);
  let f = 0;
  return PLAN.map(({ kind, percent }, index) => {
    let frac: number;
    let label: string;
    if (percent) {
      do frac = rng.int(8, 92) / 100;
      while (Math.abs(frac - 0.5) < 0.04 || FRACS.some(([x]) => Math.abs(x - frac) < 0.015));
      label = `${Math.round(frac * 100)}%`;
    } else [frac, label] = fracs[f++ % fracs.length]!;
    return { index, kind, pts: makePath(kind, rng), frac, label };
  });
}

/** Cumulative lengths along the polyline. */
export function lengths(pts: readonly Pt[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++) out.push(out[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return out;
}

export function pointAt(pts: readonly Pt[], frac: number): Pt {
  const cum = lengths(pts);
  const d = Math.max(0, Math.min(1, frac)) * cum[cum.length - 1]!;
  let i = 1;
  while (i < pts.length - 1 && cum[i]! < d) i++;
  const seg = cum[i]! - cum[i - 1]!;
  const t = seg > 0 ? (d - cum[i - 1]!) / seg : 0;
  const [ax, ay] = pts[i - 1]!;
  const [bx, by] = pts[i]!;
  return [ax + (bx - ax) * t, ay + (by - ay) * t];
}

/** Share of the length (0..1) of the point on the path nearest to (x, y), and how far away that is. */
export function nearest(pts: readonly Pt[], x: number, y: number): { frac: number; dist: number } {
  const cum = lengths(pts);
  const total = cum[cum.length - 1]! || 1;
  let best = { frac: 0, dist: Infinity };
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1]!;
    const [bx, by] = pts[i]!;
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    const d = Math.hypot(ax + dx * t - x, ay + dy * t - y);
    if (d < best.dist) best = { frac: (cum[i - 1]! + Math.sqrt(l2) * t) / total, dist: d };
  }
  return best;
}

const CURVE: AccuracyCurve = { perfect: 1, zero: 12 };
export const SPEED: SpeedCurve = { max: 60, windowMs: 8000, fastestMs: 1000, power: 1.5 };

export interface Mark extends Judged {
  /** where you put it, 0..1 (null = time ran out) */
  at: number | null;
  /** signed error in % of length */
  signed: number;
}

export function scoreMark(r: Round, at: number | null, ms: number, streak: number): Mark {
  if (at === null) return { ...judge(Infinity, CURVE, { streak }), at, signed: 0 };
  const signed = (at - r.frac) * 100;
  return { ...judge(signed, CURVE, { streak, ms, speed: SPEED }), at, signed: Math.round(signed * 10) / 10 };
}
