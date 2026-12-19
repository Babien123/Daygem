import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import { createRng } from "@/platform/rng";

/**
 * Eclipse: a ball rolls in and slips behind a wall. Tap the moment it reaches the gold line
 * you can't see it cross. Later it slows down, speeds up, or bounces off a post behind the wall
 * and you tap when it comes back out. Scored on how many milliseconds off you were.
 */

export const ROUNDS = 10;
export const VIEW_W = 160;
export const VIEW_H = 100;
export const BALL_R = 4;
export const X0 = 10;
/** The ball waits this long before it starts rolling. */
export const READY_MS = 700;
/** No tap this long after the moment counts as a miss. */
export const LATE_MS = 900;

export type MotionKind = "steady" | "slowing" | "speeding" | "bounce";

export interface Round {
  index: number;
  kind: MotionKind;
  /** true: rolls right to left (drawn mirrored) */
  flip: boolean;
  wallFrom: number;
  wallTo: number;
  /** where the gold line is (for bounce: the wall's near edge, on the way back) */
  lineX: number;
  /** for bounce: the post it bounces off */
  postX: number;
  /** speed at the start, units per ms */
  v0: number;
  /** acceleration, units per ms² (negative = slowing) */
  acc: number;
  /** ms after the start of the roll when the ball reaches the line */
  targetMs: number;
}

const PLAN: readonly MotionKind[] = ["steady", "steady", "steady", "steady", "slowing", "steady", "slowing", "speeding", "bounce", "bounce"];

/** Ball x (unflipped) at t ms after the roll starts. */
export function ballX(r: Round, t: number): number {
  const tt = Math.max(0, t);
  if (r.kind === "bounce") {
    const x = X0 + r.v0 * tt;
    const hit = r.postX - BALL_R;
    return x <= hit ? x : hit - (x - hit);
  }
  if (r.acc < 0) {
    // Slowing: it stops when the speed reaches zero.
    const stopT = -r.v0 / r.acc;
    const u = Math.min(tt, stopT);
    return X0 + r.v0 * u + 0.5 * r.acc * u * u;
  }
  return X0 + r.v0 * tt + 0.5 * r.acc * tt * tt;
}

function timeTo(dist: number, v0: number, acc: number): number {
  if (Math.abs(acc) < 1e-12) return dist / v0;
  const disc = v0 * v0 + 2 * acc * dist;
  return (-v0 + Math.sqrt(Math.max(0, disc))) / acc;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`eclipse:${seed}`);
  return PLAN.map((kind, index) => {
    const flip = rng.next() < 0.4;
    const late = index >= 5;
    const wallFrom = Math.round(rng.range(52, 72));
    // Visible run-in time before the ball reaches the wall.
    const runMs = rng.range(late ? 650 : 800, late ? 1100 : 1300);
    const runDist = wallFrom - X0;
    if (kind === "bounce") {
      const wallTo = VIEW_W - 4;
      const postX = Math.round(rng.range(wallFrom + 28, wallTo - 8));
      const v0 = runDist / runMs;
      const dist = postX - BALL_R - X0 + (postX - BALL_R - wallFrom);
      return { index, kind, flip, wallFrom, wallTo, lineX: wallFrom, postX, v0, acc: 0, targetMs: Math.round(dist / v0) };
    }
    const width = Math.round(rng.range(index < 3 ? 34 : 46, index < 3 ? 50 : 76));
    const wallTo = Math.min(VIEW_W - 6, wallFrom + width);
    const lineX = Math.round(rng.range(wallFrom + (wallTo - wallFrom) * 0.45, wallTo - 4));
    const dist = lineX - X0;
    let v0: number;
    let acc = 0;
    if (kind === "steady") v0 = runDist / runMs;
    else {
      // Speed at the line is k times the starting speed.
      const k = kind === "slowing" ? rng.range(0.35, 0.6) : rng.range(1.7, 2.3);
      // Pick v0 so the run-in still takes about runMs.
      v0 = (runDist / runMs) * (kind === "slowing" ? 1.25 : 0.7);
      acc = (v0 * v0 * (k * k - 1)) / (2 * dist);
    }
    return { index, kind, flip, wallFrom, wallTo, lineX, postX: 0, v0, acc, targetMs: Math.round(timeTo(dist, v0, acc)) };
  });
}

const CURVE: AccuracyCurve = { perfect: 25, zero: 360, power: 1.3 };

export interface Tap extends Judged {
  /** signed ms, negative = early; null = never tapped */
  offMs: number | null;
  tapMs: number | null;
}

export function scoreTap(r: Round, tapMs: number | null, streak: number): Tap {
  if (tapMs === null) return { ...judge(Infinity, CURVE, { streak }), offMs: null, tapMs };
  const off = Math.round(tapMs - r.targetMs);
  return { ...judge(off, CURVE, { streak }), offMs: off, tapMs: Math.round(tapMs) };
}
