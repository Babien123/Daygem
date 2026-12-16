import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Trail: numbers appear on a grid. Tap 1, and the rest hide. Keep tapping in order.
 * Each level adds a number. Two mistakes end the run. Layouts come from the seed.
 */

export const COLS = 8;
export const ROWS = 5;
export const START_COUNT = 4;
export const LIVES = 2;
export const MAX_LEVELS = 30;

/** For each level, the cell (0..COLS*ROWS-1) of number 1, 2, 3 ... */
export function createLayouts(seed: string): number[][] {
  const rng = createRng(`trail:${seed}`);
  const cells = Array.from({ length: COLS * ROWS }, (_, i) => i);
  return Array.from({ length: MAX_LEVELS }, (_, i) => rng.shuffle(cells).slice(0, Math.min(START_COUNT + i, cells.length)));
}

export const levelPoints = (count: number) => 8 * count * count;

export interface Level extends RoundOutcome {
  count: number;
  cleared: boolean;
}

export const cleared = (count: number): Level => ({ count, cleared: true, points: levelPoints(count), quality: Math.min(1, count / 14) });
export const failed = (count: number): Level => ({ count, cleared: false, points: 0, quality: 0 });
