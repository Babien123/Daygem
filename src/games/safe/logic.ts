import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Safe: watch a safe's dial spin, right, left, right, stopping at each number of the combination.
 * Then the dial goes back to 0 and you turn it to the same stops yourself. The dial only has a
 * number every ten ticks, so it is the feel of where it stopped that you remember, not a list of
 * digits. Close counts: the nearer each stop, the more it pays.
 */

export const TICKS = 60;
export const DEG = 360 / TICKS;

export interface Safe {
  index: number;
  stops: number[];
  /** +1: the dial turns clockwise (numbers under the pointer go down), -1: anticlockwise. Alternates. */
  dirs: (1 | -1)[];
  /** Ticks travelled to reach each stop, always in that stop's direction. */
  travel: number[];
  stopMs: number;
}

interface Spec {
  stops: number;
  stopMs: number;
}

export const PLAN: readonly Spec[] = [
  { stops: 2, stopMs: 1000 },
  { stops: 3, stopMs: 950 },
  { stops: 3, stopMs: 850 },
  { stops: 4, stopMs: 850 },
  { stops: 4, stopMs: 750 },
  { stops: 5, stopMs: 750 },
];

/** Shortest distance between two ticks around the dial. */
export function dist(a: number, b: number): number {
  const d = Math.abs((((a - b) % TICKS) + TICKS) % TICKS);
  return Math.min(d, TICKS - d);
}

/** How far the dial turns from `from` to `to` going in `dir`. */
export function travelBetween(from: number, to: number, dir: 1 | -1): number {
  // Clockwise turning lowers the number under the pointer.
  return dir === 1 ? (((from - to) % TICKS) + TICKS) % TICKS : (((to - from) % TICKS) + TICKS) % TICKS;
}

export function createSafes(seed: string): Safe[] {
  const rng = createRng(`safe:${seed}`);
  return PLAN.map((spec, index) => {
    const stops: number[] = [];
    const dirs: (1 | -1)[] = [];
    const travel: number[] = [];
    let at = 0;
    for (let k = 0; k < spec.stops; k++) {
      const dir: 1 | -1 = k % 2 === 0 ? 1 : -1;
      // Stops are well apart from each other and from 0, and never right on a labelled number.
      let t = 0;
      for (let tries = 0; tries < 200; tries++) {
        t = rng.int(0, TICKS - 1);
        const far = dist(t, 0) >= 4 && stops.every((s) => dist(s, t) >= 6) && t % 10 !== 0;
        const move = travelBetween(at, t, dir);
        if (far && move >= 9) break;
      }
      stops.push(t);
      dirs.push(dir);
      travel.push(travelBetween(at, t, dir));
      at = t;
    }
    return { index, stops, dirs, travel, stopMs: spec.stopMs };
  });
}

/** How long the dial takes to turn a given number of ticks. */
export function spinMs(ticks: number): number {
  return Math.round(380 + ticks * 13);
}

/** Points by how many ticks off a stop is. */
export const POINTS_BY_OFF = [100, 75, 45, 20] as const;

export interface Setting extends RoundOutcome {
  off: number;
  multiplier: number;
  given: number;
  /** A near or exact hit, which keeps the combo going. */
  close: boolean;
}

export function scoreStop(target: number, given: number, streak: number): Setting {
  const off = dist(target, given);
  const base = POINTS_BY_OFF[off] ?? 0;
  const close = off <= 1;
  const multiplier = close ? comboMultiplier(streak) : 1;
  return { off, multiplier, given, close, points: Math.round(base * multiplier), quality: base / 100 };
}

/** The safe opens when every stop is within one tick. */
export function opens(settings: readonly Setting[]): boolean {
  return settings.length > 0 && settings.every((s) => s.close);
}

export const OPEN_BONUS = 60;
