import type { RoundOutcome } from "@/platform/types";

/*
 * Shared scoring pieces, so every game feels the same:
 *   base      flat points for a correct (or good enough) answer
 *   speed     a bonus that grows steeply the faster you answer
 *   combo     x1.0, x1.1 ... up to x1.5 for consecutive good rounds
 */

export interface SpeedCurve {
  /** Bonus at (or below) `fastestMs`. */
  max: number;
  /** After this many ms the bonus is 0. */
  windowMs: number;
  /** Times below this are treated as this, so a script can't beat a fast human. */
  fastestMs: number;
  /** Steepness. Higher pays more for being really fast. */
  power: number;
}

export function speedBonus(elapsedMs: number, c: SpeedCurve): number {
  const t = Math.min(c.windowMs, Math.max(c.fastestMs, elapsedMs));
  const span = Math.max(1, c.windowMs - c.fastestMs);
  return Math.round(c.max * (1 - (t - c.fastestMs) / span) ** c.power);
}

export const COMBO_STEP = 0.1;
export const COMBO_MAX = 1.5;

export function comboMultiplier(streak: number): number {
  return Math.min(COMBO_MAX, 1 + streak * COMBO_STEP);
}

/** Consecutive rounds at the end that kept the combo going. */
export function streakOf<T>(rounds: readonly T[], kept: (r: T) => boolean): number {
  let n = 0;
  for (let i = rounds.length - 1; i >= 0 && kept(rounds[i]!); i--) n++;
  return n;
}

export function sumPoints(rounds: readonly RoundOutcome[]): number {
  return rounds.reduce((t, r) => t + r.points, 0);
}
