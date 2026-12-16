import { createRng } from "@/platform/rng";

/*
 * Angle: two arms meet at a point. How many degrees between them?
 * Answers go from 5 to 355 (reflex angles included later on).
 */

export const ROUNDS = 8;

export interface Round {
  /** the angle to estimate, degrees */
  deg: number;
  /** direction of the first arm, degrees (0 = right, counter-clockwise) */
  start: number;
  /** arm lengths as a fraction of the view, to avoid judging by tip distance */
  armA: number;
  armB: number;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`angle:${seed}`);
  const out: Round[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    let deg: number;
    for (;;) {
      deg = i < 4 ? rng.int(8, 172) : rng.int(8, 352);
      // Avoid the easy anchors (right angles, straight line) give or take a few degrees.
      if ([0, 90, 180, 270, 360].every((a) => Math.abs(deg - a) > 6)) break;
    }
    out.push({ deg, start: rng.int(0, 359), armA: rng.range(0.6, 0.95), armB: rng.range(0.6, 0.95) });
  }
  return out;
}

export interface Guess {
  guess: number;
  off: number;
  points: number;
  quality: number;
}

/** 250 if exact, falling off to 0 at 30 degrees out. */
export function scoreGuess(r: Round, guess: number): Guess {
  const off = Math.abs(guess - r.deg);
  const points = off >= 30 ? 0 : Math.round(250 * (1 - off / 30) ** 1.6);
  return { guess, off, points, quality: points / 250 };
}

export function verdict(off: number): string {
  if (off === 0) return "Exactly!";
  if (off <= 2) return "Spot on";
  if (off <= 6) return "Very close";
  if (off <= 14) return "Close";
  return "Way off";
}
