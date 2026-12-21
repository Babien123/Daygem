import { lerp } from "@/games/kit/reaction-kit";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Tether: an orb wanders a square arena (coordinates 0..100) along a smooth seeded path. Keep the
 * cursor within its ring. The path is a cubic Hermite spline through timed waypoints; a "dart" is a
 * stop (the telegraph), then a short, fast dash. Everything is a pure function of time.
 */

export const DURATION_MS = 45_000;
export const MIN = 9;
export const MAX = 91;
/** The orb holds still this long before a dart: the tell. */
export const TELL_MS = 300;
export const DART_MS = 260;

export interface Waypoint {
  t: number;
  x: number;
  y: number;
  /** 1 to pass through smoothly, 0 to arrive at rest */
  flow: number;
}

export interface Course {
  points: Waypoint[];
  /** start times of the dashes (the tell runs TELL_MS before each) */
  darts: number[];
}

const clamp = (v: number) => Math.max(MIN + 3, Math.min(MAX - 3, v));

export function createCourse(seed: string): Course {
  const rng = createRng(`tether:${seed}`);
  const points: Waypoint[] = [
    { t: 0, x: 50, y: 50, flow: 0 },
    { t: 900, x: 50, y: 50, flow: 0 },
  ];
  const darts: number[] = [];
  let t = 900;
  let x = 50;
  let y = 50;
  let heading = rng.range(0, Math.PI * 2);
  while (t < DURATION_MS + 1500) {
    const p = Math.min(1, t / DURATION_MS);
    if (t > 5000 && rng.next() < lerp(0.08, 0.2, p) && t < DURATION_MS - 1000) {
      // A dart: stop, hold for the tell, then dash a long way.
      points.push({ t: t + 180, x, y, flow: 0 });
      points.push({ t: t + 180 + TELL_MS, x, y, flow: 0 });
      t += 180 + TELL_MS;
      darts.push(t);
      const a = rng.range(0, Math.PI * 2);
      const len = rng.range(26, 36);
      let nx = x + Math.cos(a) * len;
      let ny = y + Math.sin(a) * len;
      // Bounce off the walls so the dash stays long.
      if (nx < MIN + 3 || nx > MAX - 3) nx = x - Math.cos(a) * len;
      if (ny < MIN + 3 || ny > MAX - 3) ny = y - Math.sin(a) * len;
      x = clamp(nx);
      y = clamp(ny);
      t += DART_MS;
      points.push({ t, x, y, flow: 0 });
      t += 120;
      points.push({ t, x, y, flow: 0 });
      continue;
    }
    const dur = lerp(1050, 560, p) * rng.range(0.8, 1.2);
    heading += rng.range(-1.6, 1.6);
    // Lean back towards the middle when near a wall.
    const toMid = Math.atan2(50 - y, 50 - x);
    const near = Math.max(Math.abs(x - 50), Math.abs(y - 50)) / 40;
    if (near > 0.6) heading = toMid + rng.range(-0.9, 0.9);
    const len = lerp(13, 24, p) * rng.range(0.7, 1.3);
    x = clamp(x + Math.cos(heading) * len);
    y = clamp(y + Math.sin(heading) * len);
    t += dur;
    points.push({ t, x, y, flow: 1 });
  }
  return { points: points.map((w) => ({ ...w, t: Math.round(w.t), x: Math.round(w.x * 100) / 100, y: Math.round(w.y * 100) / 100 })), darts: darts.map(Math.round) };
}

function tangent(ps: Waypoint[], i: number, axis: "x" | "y"): number {
  const w = ps[i]!;
  if (!w.flow || i === 0 || i === ps.length - 1) return 0;
  const a = ps[i - 1]!;
  const b = ps[i + 1]!;
  return ((b[axis] - a[axis]) / (b.t - a.t)) * w.flow;
}

/** Orb position at `ms`. */
export function orbAt(c: Course, ms: number): { x: number; y: number } {
  const ps = c.points;
  if (ms <= ps[0]!.t) return { x: ps[0]!.x, y: ps[0]!.y };
  let i = 1;
  while (i < ps.length - 1 && ps[i]!.t < ms) i++;
  const a = ps[i - 1]!;
  const b = ps[i]!;
  const span = Math.max(1, b.t - a.t);
  const u = Math.max(0, Math.min(1, (ms - a.t) / span));
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
  const h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2;
  const h11 = u ** 3 - u ** 2;
  const f = (axis: "x" | "y") => h00 * a[axis] + h10 * span * tangent(ps, i - 1, axis) + h01 * b[axis] + h11 * span * tangent(ps, i, axis);
  return { x: Math.max(MIN, Math.min(MAX, f("x"))), y: Math.max(MIN, Math.min(MAX, f("y"))) };
}

/** Is the orb holding still before a dash at `ms`? */
export const tellAt = (c: Course, ms: number) => c.darts.some((d) => ms >= d - TELL_MS && ms < d);

/** Ring radius at `ms`, in arena units. */
export const radiusAt = (ms: number) => lerp(10.5, 6.5, ms / DURATION_MS);

/** Points per second while on target, before the lock multiplier. */
export const RATE = 20;
export const LOCK_FULL_MS = 2400;
export const MAX_MULT = 3;
export const multOf = (lockMs: number) => 1 + (MAX_MULT - 1) * Math.min(1, lockMs / LOCK_FULL_MS);

/** Off target the lock drains this many times faster than it builds, so a short slip costs a little, a long one all of it. */
export const DRAIN = 4;
export const drain = (lockMs: number, dtMs: number) => Math.max(0, lockMs - dtMs * DRAIN);

/** Points earned over `dtMs` on target, having already been locked on for `lockMs`. */
export function gain(dtMs: number, lockMs: number): number {
  return (RATE * dtMs * multOf(lockMs + dtMs / 2)) / 1000;
}

export const BUCKET_MS = 1500;
export const BUCKETS = DURATION_MS / BUCKET_MS;

export interface Bucket extends RoundOutcome {
  onMs: number;
}

/** Turn per-bucket tallies into rounds. */
export function toRounds(buckets: readonly { points: number; onMs: number }[]): Bucket[] {
  return Array.from({ length: BUCKETS }, (_, i) => {
    const b = buckets[i] ?? { points: 0, onMs: 0 };
    return { points: Math.round(b.points), onMs: b.onMs, quality: Math.max(0, Math.min(1, b.onMs / BUCKET_MS)) };
  });
}
