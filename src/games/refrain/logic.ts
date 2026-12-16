import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Refrain: a tune grows one note at a time. Play it back on five keys.
 * For the first levels the keys light up as they play; after that it's by ear only.
 */

/** Five-note pentatonic scale (C D E G A), semitones from A4. Any order sounds musical. */
export const NOTES = [-9, -7, -5, -2, 0] as const;
export const KEYS = NOTES.length;
export const MAX_LEVEL = 16;
export const LIVES = 3;
/** From this level on, keys stay dark while the tune plays. */
export const EAR_ONLY_FROM = 4;

export function createTune(seed: string): number[] {
  const rng = createRng(`refrain:${seed}`);
  const tune: number[] = [];
  while (tune.length < MAX_LEVEL) {
    const k = rng.int(0, KEYS - 1);
    // No more than two of the same note in a row: three repeats is a rhythm, not a tune.
    if (tune.length >= 2 && tune[tune.length - 1] === k && tune[tune.length - 2] === k) continue;
    tune.push(k);
  }
  return tune;
}

/** Tunes speed up a little as they grow. */
export const noteMs = (level: number) => Math.max(330, 520 - level * 14);

export const earOnly = (level: number) => level >= EAR_ONLY_FROM;

/** Points for clearing a level: 10 per note, doubled when it was by ear only. */
export function levelPoints(level: number): RoundOutcome {
  const points = level * 10 * (earOnly(level) ? 2 : 1);
  return { points, quality: Math.min(1, level / 12) };
}
