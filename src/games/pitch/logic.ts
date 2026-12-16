import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Pitch: two notes, is the second higher or lower? Every right answer brings them closer
 * together (a staircase), every miss costs a life and widens the gap again.
 * Your result is the finest difference you heard, in cents (100 cents = one semitone).
 */

export const LIVES = 3;
export const MAX_PAIRS = 24;
export const START_CENTS = 300;
export const MIN_CENTS = 3;

export interface Pair {
  index: number;
  /** first note, in semitones from A4 */
  base: number;
  /** is the second note higher? */
  up: boolean;
}

export function createPairs(seed: string): Pair[] {
  const rng = createRng(`pitch:${seed}`);
  return Array.from({ length: MAX_PAIRS }, (_, index) => ({
    index,
    // Roughly A3 to E5: comfortable on phone speakers and laptop speakers alike.
    base: Math.round(rng.range(-12, 7) * 4) / 4,
    up: rng.next() < 0.5,
  }));
}

export function nextCents(cents: number, right: boolean): number {
  const n = right ? cents * 0.68 : cents * 1.5;
  return Math.round(Math.max(MIN_CENTS, Math.min(START_CENTS, n)));
}

export interface Answer extends RoundOutcome {
  right: boolean;
  cents: number;
}

/** A right answer pays more the finer the difference: 100 at 300 cents, ~1000 at 3 cents. */
export function scoreAnswer(cents: number, right: boolean): Answer {
  if (!right) return { right, cents, points: 0, quality: 0 };
  const points = Math.round(100 * Math.sqrt(START_CENTS / cents));
  const quality = Math.min(1, Math.log(START_CENTS / cents) / Math.log(START_CENTS / MIN_CENTS) + 0.2);
  return { right, cents, points, quality };
}

/** The finest difference answered right (null if none). */
export const finest = (answers: readonly Answer[]) => answers.reduce<number | null>((m, a) => (a.right && (m === null || a.cents < m) ? a.cents : m), null);

export function earLabel(cents: number | null): string {
  if (cents === null) return "Keep listening";
  if (cents <= 6) return "Golden ear";
  if (cents <= 15) return "Musician's ear";
  if (cents <= 40) return "Sharp ear";
  if (cents <= 100) return "Good ear";
  return "Warming up";
}
