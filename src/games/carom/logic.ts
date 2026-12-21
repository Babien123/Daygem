import { type AccuracyCurve, judge, type Judged } from "@/games/kit/estimationScore";
import type { SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/**
 * Carom: a billiard ball and a short aim line. Imagine the shot and tap where it hits the 1st,
 * 2nd or 3rd cushion. Walls reflect like a mirror (no spin, no friction). Error is the distance
 * from your mark on the rail to the true hit point, in board units.
 *
 * Board units: the ball's centre moves inside [X0, X1] x [Y0, Y1]; the cushions are drawn one ball
 * radius further out.
 */

export const ROUNDS = 10;
export const ROUND_MS = 12_000;
export const VIEW_W = 140;
export const VIEW_H = 80;
export const X0 = 12;
export const X1 = 128;
export const Y0 = 12;
export const Y1 = 68;
export const BALL_R = 2.2;

export type Pt = [number, number];

export interface Round {
  index: number;
  ball: Pt;
  /** direction, radians (y down) */
  angle: number;
  /** cushion to tap: 1 = the first one it touches */
  cushion: number;
  /** length of the aim line drawn from the ball */
  aim: number;
  /** ball path: start, each cushion hit; the last point is the answer */
  path: Pt[];
}

const PLAN: readonly { cushion: number; aim: number }[] = [
  { cushion: 1, aim: 16 },
  { cushion: 1, aim: 12 },
  { cushion: 2, aim: 16 },
  { cushion: 2, aim: 14 },
  { cushion: 2, aim: 12 },
  { cushion: 2, aim: 10 },
  { cushion: 3, aim: 14 },
  { cushion: 3, aim: 12 },
  { cushion: 3, aim: 10 },
  { cushion: 3, aim: 10 },
];

const r2 = (v: number) => Math.round(v * 100) / 100;
const r4 = (v: number) => Math.round(v * 10000) / 10000;

/** The ball's path from `ball` along `angle`, through `hits` cushion contacts. */
export function trace(ball: Pt, angle: number, hits: number): Pt[] {
  let [x, y] = ball;
  let dx = Math.cos(angle);
  let dy = Math.sin(angle);
  const out: Pt[] = [[x, y]];
  for (let i = 0; i < hits; i++) {
    const tx = dx > 1e-9 ? (X1 - x) / dx : dx < -1e-9 ? (X0 - x) / dx : Infinity;
    const ty = dy > 1e-9 ? (Y1 - y) / dy : dy < -1e-9 ? (Y0 - y) / dy : Infinity;
    const t = Math.min(tx, ty);
    x += dx * t;
    y += dy * t;
    out.push([x, y]);
    if (tx <= ty) dx = -dx;
    if (ty <= tx) dy = -dy;
  }
  return out;
}

export function pathLength(p: readonly Pt[]): number {
  let l = 0;
  for (let i = 1; i < p.length; i++) l += Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]);
  return l;
}

/** Nearest point on the rail line (the rectangle the ball's centre bounces inside). */
export function snapToRail(x: number, y: number): Pt {
  const cx = Math.max(X0, Math.min(X1, x));
  const cy = Math.max(Y0, Math.min(Y1, y));
  // Outside the table the clamped point is already on the rail.
  if (x < X0 || x > X1 || y < Y0 || y > Y1) return [r2(cx), r2(cy)];
  const opts: [number, Pt][] = [
    [x - X0, [X0, y]],
    [X1 - x, [X1, y]],
    [y - Y0, [x, Y0]],
    [Y1 - y, [x, Y1]],
  ];
  opts.sort((a, b) => a[0] - b[0]);
  const p = opts[0]![1];
  return [r2(p[0]), r2(p[1])];
}

function nearCorner(p: Pt): boolean {
  const near = (v: number, a: number, b: number) => Math.min(Math.abs(v - a), Math.abs(v - b));
  return near(p[0], X0, X1) < 9 && near(p[1], Y0, Y1) < 9;
}

function makeRound(index: number, plan: { cushion: number; aim: number }, rng: Rng): Round {
  for (let tries = 0; ; tries++) {
    const ball: Pt = [r2(rng.range(X0 + 14, X1 - 14)), r2(rng.range(Y0 + 10, Y1 - 10))];
    // Stay well clear of straight-on shots and of 45 degrees exactly.
    const base = rng.pick([0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]);
    const off = rng.range(0.28, 1.29) * (rng.next() < 0.5 ? -1 : 1);
    const angle = r4(base + off);
    const path = trace(ball, angle, plan.cushion);
    const firstLeg = Math.hypot(path[1]![0] - ball[0], path[1]![1] - ball[1]);
    const ok = path.slice(1).every((p) => !nearCorner(p)) && firstLeg > plan.aim + 14 && pathLength(path) < 330;
    if (ok || tries > 300) return { index, ball, angle, cushion: plan.cushion, aim: plan.aim, path: path.map(([x, y]): Pt => [r2(x), r2(y)]) };
  }
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`carom:${seed}`);
  return PLAN.map((p, i) => makeRound(i, p, rng));
}

/** Where the ball is after travelling `d` units along the path. */
export function along(path: readonly Pt[], d: number): { p: Pt; leg: number } {
  let left = Math.max(0, d);
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1]!;
    const [bx, by] = path[i]!;
    const l = Math.hypot(bx - ax, by - ay);
    if (left <= l) {
      const t = l > 0 ? left / l : 0;
      return { p: [ax + (bx - ax) * t, ay + (by - ay) * t], leg: i - 1 };
    }
    left -= l;
  }
  return { p: path[path.length - 1]!, leg: path.length - 2 };
}

const CURVE: AccuracyCurve = { perfect: 1.5, zero: 22 };
export const SPEED: SpeedCurve = { max: 60, windowMs: 9000, fastestMs: 1500, power: 1.5 };

export interface Mark extends Judged {
  at: Pt | null;
  off: number;
}

export function scoreMark(r: Round, at: Pt | null, ms: number, streak: number): Mark {
  if (at === null) return { ...judge(Infinity, CURVE, { streak }), at, off: 0 };
  const end = r.path[r.path.length - 1]!;
  const off = Math.hypot(at[0] - end[0], at[1] - end[1]);
  return { ...judge(off, CURVE, { streak, ms, speed: SPEED }), at, off: r2(off) };
}
