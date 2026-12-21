import { lerp } from "@/games/kit/reaction-kit";
import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Junction: a rail tree with two switches. Gems roll down it, all at the same speed, which rises
 * steadily with the clock (so they never overtake). Switch A sends a gem left (bin 0) or right, to
 * switch B, which sends it to bin 1 (left) or bin 2 (right). Drawing units: a 100 × 120 board.
 */

export const GEMS = 40;
export const W = 100;
export const H = 120;

/** Rail speed in board units per second: V0 at the start, rising by ACC every second. */
export const V0 = 30;
export const ACC = 0.7;

/** Distance rolled since the start after `ms` (exact integral of the speed). */
export function distAt(ms: number): number {
  const t = Math.max(0, ms) / 1000;
  return V0 * t + (ACC * t * t) / 2;
}
/** Inverse of distAt: the time (ms) at which the rails have rolled `d`. */
export function timeAt(d: number): number {
  return ((-V0 + Math.sqrt(V0 * V0 + 2 * ACC * Math.max(0, d))) / ACC) * 1000;
}
export const speedAt = (ms: number) => V0 + (ACC * Math.max(0, ms)) / 1000;

type Pt = readonly [number, number];
export interface Seg {
  pts: Pt[];
  /** cumulative length at each point */
  cum: number[];
  len: number;
}

function cubic(a: Pt, b: Pt, c: Pt, d: Pt, n = 16): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]] as const;
  });
}
function seg(pts: Pt[]): Seg {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return { pts, cum, len: cum[cum.length - 1]! };
}

export const FORK_A: Pt = [50, 30];
export const FORK_B: Pt = [70, 58];
export const BIN_X = [24, 56, 86] as const;
export const BIN_TOP = 104;

export const SEGS = {
  entry: seg([[50, -6], FORK_A]),
  left: seg([...cubic(FORK_A, [50, 42], [24, 40], [24, 56]), [24, BIN_TOP]]),
  right: seg([...cubic(FORK_A, [50, 42], [70, 40], [70, 52]), FORK_B]),
  rightLeft: seg([...cubic(FORK_B, [70, 68], [56, 66], [56, 78]), [56, BIN_TOP]]),
  rightRight: seg([...cubic(FORK_B, [70, 68], [86, 66], [86, 78]), [86, BIN_TOP]]),
};

export function pointOn(s: Seg, d: number): Pt {
  if (d <= 0) return s.pts[0]!;
  if (d >= s.len) return s.pts[s.pts.length - 1]!;
  let i = 1;
  while (s.cum[i]! < d) i++;
  const t = (d - s.cum[i - 1]!) / (s.cum[i]! - s.cum[i - 1]!);
  const a = s.pts[i - 1]!;
  const b = s.pts[i]!;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

export type Way = "L" | "R";
export interface Route {
  a?: Way;
  b?: Way;
}

/** Where a gem is after rolling `d`, given the way each switch sent it (undefined: not reached yet). */
export function placeOf(d: number, r: Route): Pt {
  const { entry, left, right, rightLeft, rightRight } = SEGS;
  if (d <= entry.len || !r.a) return pointOn(entry, d);
  d -= entry.len;
  if (r.a === "L") return pointOn(left, d);
  if (d <= right.len || !r.b) return pointOn(right, d);
  return pointOn(r.b === "L" ? rightLeft : rightRight, d - right.len);
}

export const lengthOf = (r: Route) => SEGS.entry.len + (r.a === "L" ? SEGS.left.len : SEGS.right.len + (r.b === "L" ? SEGS.rightLeft.len : SEGS.rightRight.len));
export const binOf = (r: Route) => (r.a === "L" ? 0 : r.b === "L" ? 1 : 2);
/** The switch settings a gem of colour `c` needs. */
export const needA = (c: number): Way => (c === 0 ? "L" : "R");
export const needB = (c: number): Way => (c === 1 ? "L" : "R");

export interface Gem {
  index: number;
  /** 0 teal (left), 1 amber (middle), 2 rose (right) */
  color: number;
  /** rail distance at which it enters (it is then at the top of the entry rail) */
  spawnDist: number;
  /** ms after the start when it enters */
  atMs: number;
}

/** Space between gems on the rails, in board units: wide early on, tight at the end. */
export const MIN_SPACING = 27;

export function createGems(seed: string): Gem[] {
  const rng = createRng(`junction:${seed}`);
  const out: Gem[] = [];
  let d = 20;
  let prev = -1;
  for (let i = 0; i < GEMS; i++) {
    const p = i / GEMS;
    // A colour different from the last one most of the time, so the switches have work to do.
    let color = rng.int(0, 2);
    if (color === prev && rng.next() < 0.55) color = (color + rng.int(1, 2)) % 3;
    out.push({ index: i, color, spawnDist: Math.round(d * 10) / 10, atMs: Math.round(timeAt(d)) });
    prev = color;
    d += Math.max(MIN_SPACING, lerp(50, 29, p) * rng.range(0.92, 1.3));
  }
  return out;
}

export interface Drop extends RoundOutcome {
  ok: boolean;
  bin: number;
  color: number;
  mult: number;
}

export const POINTS = 100;

export function scoreDrop(color: number, bin: number, streak: number): Drop {
  const ok = color === bin;
  const mult = ok ? comboMultiplier(streak) : 1;
  return { ok, bin, color, mult, points: ok ? Math.round(POINTS * mult) : 0, quality: ok ? 1 : 0 };
}
