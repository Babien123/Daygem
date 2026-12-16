import { createRng } from "@/platform/rng";

/*
 * Tick: start a stopwatch, watch it for one second, then it hides. Stop it at
 * the target time by feel alone.
 */

export const ROUNDS = 6;
export const VISIBLE_MS = 1000;

export function createTargets(seed: string): number[] {
  const rng = createRng(`tick:${seed}`);
  // Two short, two medium, two long, in a shuffled order; hundredths so nobody can count whole seconds.
  const bands: [number, number][] = [[2.5, 4], [2.5, 4], [4.5, 6.5], [4.5, 6.5], [7, 9.5], [7, 9.5]];
  return rng.shuffle(bands).map(([lo, hi]) => Math.round(rng.range(lo, hi) * 100) * 10);
}

export interface Stop {
  target: number;
  ms: number;
  err: number;
  points: number;
  quality: number;
}

/** 250 within 15 ms, falling to 0 at 1.2 seconds out. */
export function scoreStop(target: number, ms: number): Stop {
  const err = ms - target;
  const e = Math.abs(err);
  const points = e <= 15 ? 250 : e >= 1200 ? 0 : Math.round(250 * (1 - (e - 15) / 1185) ** 2);
  return { target, ms, err, points, quality: points / 250 };
}

export function verdict(err: number): string {
  const e = Math.abs(err);
  if (e <= 15) return "Perfect timing";
  if (e <= 60) return "Superb";
  if (e <= 150) return "Great";
  if (e <= 450) return err < 0 ? "A bit early" : "A bit late";
  return err < 0 ? "Way too early" : "Way too late";
}
