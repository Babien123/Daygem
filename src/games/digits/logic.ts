import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Digits: a number flashes up. Type it back. Every level adds a digit.
 * One wrong answer ends the run. Numbers come from the seed.
 */

export const START_LENGTH = 3;
export const MAX_LEVELS = 40;

export function createNumbers(seed: string): string[] {
  const rng = createRng(`digits:${seed}`);
  return Array.from({ length: MAX_LEVELS }, (_, i) => {
    const n = START_LENGTH + i;
    let out = String(rng.int(1, 9));
    while (out.length < n) {
      const d = String(rng.int(0, 9));
      // Avoid three of the same digit in a row: it reads as a typo, not a challenge.
      if (out.endsWith(d + d)) continue;
      out += d;
    }
    return out;
  });
}

/** How long a number of this length stays on screen. */
export const showMs = (length: number) => 900 + length * 550;

/** Points for clearing a level: longer numbers are worth much more. */
export const levelPoints = (length: number) => 10 * length * length;

export interface Level extends RoundOutcome {
  length: number;
  correct: boolean;
}

export function scoreAnswer(number: string, typed: string): Level {
  const clean = typed.replace(/\D/g, "");
  const correct = clean === number;
  return { length: number.length, correct, points: correct ? levelPoints(number.length) : 0, quality: correct ? Math.min(1, number.length / 12) : 0 };
}

/** Per-digit comparison for the reveal. */
export function diff(number: string, typed: string): { digit: string; ok: boolean }[] {
  const t = typed.replace(/\D/g, "");
  return Array.from({ length: Math.max(number.length, t.length) }, (_, i) => ({ digit: t[i] ?? "·", ok: t[i] === number[i] }));
}
