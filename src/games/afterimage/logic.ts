import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Afterimage: a pattern of tiles lights up on a grid for a moment. Tap the same tiles back.
 * Each level adds a tile; the grid grows every few levels. Three wrong taps in a level
 * costs a life; three lives in all.
 */

export const LIVES = 3;
export const STRIKES_PER_LEVEL = 3;
export const SHOW_MS = 1100;

/** Grid side for a level (1-based): 3x3 for levels 1-2, then 4x4 ... up to 7x7. */
export function gridFor(level: number): number {
  if (level <= 2) return 3;
  if (level <= 5) return 4;
  if (level <= 9) return 5;
  if (level <= 14) return 6;
  return 7;
}

/** Tiles to remember: starts at 3, one more each level. */
export const countFor = (level: number) => level + 2;

export interface Pattern {
  level: number;
  size: number;
  tiles: number[];
}

/**
 * Patterns for levels 1..40. sets[0] is the first try at each level; sets[1] and sets[2]
 * are fresh patterns for the retries after a lost life (never the same one twice).
 */
export function createPatterns(seed: string): Pattern[][] {
  const rng = createRng(`afterimage:${seed}`);
  const make = (level: number): Pattern => {
    const size = gridFor(level);
    const all = Array.from({ length: size * size }, (_, i) => i);
    const tiles = rng.shuffle(all).slice(0, Math.min(countFor(level), Math.floor(size * size * 0.6)));
    return { level, size, tiles: tiles.sort((a, b) => a - b) };
  };
  return Array.from({ length: LIVES }, () => Array.from({ length: 40 }, (_, i) => make(i + 1)));
}

export interface LevelResult extends RoundOutcome {
  level: number;
  cleared: boolean;
  strikes: number;
}

/** 15 per tile in the pattern, minus a little per wrong tap. Clean levels are worth more. */
export function scoreLevel(p: Pattern, strikes: number, cleared: boolean): LevelResult {
  if (!cleared) return { level: p.level, cleared, strikes, points: 0, quality: 0 };
  const base = 15 * p.tiles.length;
  const points = Math.round(base * (strikes === 0 ? 1.2 : strikes === 1 ? 1 : 0.8));
  return { level: p.level, cleared, strikes, points, quality: strikes === 0 ? 1 : strikes === 1 ? 0.7 : 0.45 };
}
