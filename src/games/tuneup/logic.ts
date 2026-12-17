import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Tune Up: match your note to a reference by ear. Your note starts 1.2 to 4.2 semitones off,
 * and the dial's middle is never the answer, so only your ear can find it. When the two notes are
 * close they beat (a wobble at the difference frequency), which is how real tuners do it.
 */

export const ROUNDS = 6;
export const ROUND_MS = 30_000;
/** Dial range in cents either side of where your note starts. */
export const DIAL = 600;
const SPEED: SpeedCurve = { max: 100, windowMs: ROUND_MS, fastestMs: 5000, power: 1.4 };

export interface Round {
  index: number;
  /** Reference note, semitones from A4. */
  base: number;
  /** Where your note starts, in cents from the reference. */
  start: number;
  /** Reference timbre. Your note is always a pure sine. */
  wave: "sine" | "triangle";
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`tuneup:${seed}`);
  const out: Round[] = [];
  for (let index = 0; index < ROUNDS; index++) {
    const sign = rng.next() < 0.5 ? -1 : 1;
    out.push({ index, base: rng.int(-14, -3), start: sign * rng.int(120, 420), wave: index < 3 ? "sine" : "triangle" });
  }
  return out;
}

/** Cents away from the reference for a dial position. */
export const centsAt = (r: Round, dial: number) => r.start + dial;

export interface Answer extends RoundOutcome {
  /** Signed cents away from the reference when locked in (positive = sharp). */
  cents: number;
  accuracy: number;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(cents: number, ms: number, streak: number): Answer {
  const e = Math.abs(cents);
  const accuracy = Math.round(300 * Math.max(0, 1 - e / 40) ** 1.3);
  const speed = e <= 15 ? speedBonus(ms, SPEED) : 0;
  const multiplier = e <= 10 ? comboMultiplier(streak) : 1;
  return { cents, accuracy, speed, multiplier, points: Math.round((accuracy + speed) * multiplier), quality: Math.max(0, 1 - e / 40) };
}

export function verdict(cents: number): string {
  const e = Math.abs(Math.round(cents));
  if (e <= 2) return "Spot on";
  if (e <= 6) return "Barely a hair off";
  if (e <= 15) return "Close";
  if (e <= 40) return cents > 0 ? "A little sharp" : "A little flat";
  return cents > 0 ? "Sharp" : "Flat";
}
