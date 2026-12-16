import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Dead On: a stopwatch starts, then fades out. Stop it exactly on the target time.
 * Your sense of time is the only clock you get.
 */

export const ROUNDS = 5;

export interface Round {
  index: number;
  targetMs: number;
  /** how long the clock stays visible before it fades */
  visibleMs: number;
}

/** Targets in 0.5 s steps: two short, two medium, one long. Visible time shrinks as you go. */
export function createRounds(seed: string): Round[] {
  const rng = createRng(`deadon:${seed}`);
  const pools = [
    [3000, 3500, 4000],
    [4500, 5000, 5500],
    [6000, 6500, 7000],
    [7500, 8000, 8500],
    [9000, 10000, 11000],
  ];
  const visible = [1500, 1200, 1000, 800, 600];
  return pools.map((p, index) => ({ index, targetMs: rng.pick(p), visibleMs: visible[index]! }));
}

export interface Stop extends RoundOutcome {
  errorMs: number;
}

/** 1000 for a perfect stop (within 20 ms), falling to 0 at 1.2 s off. */
export function scoreStop(targetMs: number, stoppedMs: number): Stop {
  const errorMs = Math.round(stoppedMs - targetMs);
  const a = Math.abs(errorMs);
  if (a <= 20) return { errorMs, points: 1000, quality: 1 };
  const k = Math.max(0, 1 - a / 1200);
  return { errorMs, points: Math.round(1000 * k ** 2), quality: k };
}

export function verdict(errorMs: number): string {
  const a = Math.abs(errorMs);
  if (a <= 20) return "Dead on!";
  if (a <= 80) return "Incredible";
  if (a <= 200) return "Very close";
  if (a <= 450) return "Not bad";
  return errorMs > 0 ? "Way too late" : "Way too early";
}
