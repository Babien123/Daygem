import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Tint: one tile is a slightly different shade. Find it. The grid grows and the
 * difference shrinks with every find. 45 seconds on the clock; a wrong tap costs 2.
 * Colours are OKLCH, so "slightly different" means the same to the eye at every hue.
 */

export const TIME_MS = 45_000;
export const PENALTY_MS = 2_000;
export const LEVELS = 60;

export interface Level {
  level: number; // 1-based
  size: number; // grid side
  odd: number; // index of the odd tile
  l: number; // base lightness 0..1
  c: number; // chroma
  h: number; // hue deg
  delta: number; // lightness difference of the odd tile
}

export const sizeFor = (level: number) => Math.min(8, 2 + Math.floor((level - 1) / 3));
/** Lightness gap: 0.16 at the start, approaching 0.018 by level ~40. */
export const deltaFor = (level: number) => Math.max(0.018, 0.16 * 0.94 ** (level - 1));

/** Free-play levels. Normal is the daily game and must not change. */
export interface TintSettings {
  timeMs: number;
  penaltyMs: number;
  /** Lightness gap at level 1, how fast it shrinks, and its floor. */
  start: number;
  decay: number;
  floor: number;
  /** Levels per grid size step. */
  sizeStep: number;
  maxSize: number;
}
export const SETTINGS: Record<DifficultyId, TintSettings> = {
  easy: { timeMs: 60_000, penaltyMs: 1_000, start: 0.2, decay: 0.955, floor: 0.035, sizeStep: 4, maxSize: 6 },
  normal: { timeMs: TIME_MS, penaltyMs: PENALTY_MS, start: 0.16, decay: 0.94, floor: 0.018, sizeStep: 3, maxSize: 8 },
  hard: { timeMs: 40_000, penaltyMs: 3_000, start: 0.12, decay: 0.92, floor: 0.012, sizeStep: 2, maxSize: 9 },
};

export function createLevels(seed: string, difficulty: DifficultyId = "normal"): Level[] {
  const rng = createRng(difficulty === "normal" ? `tint:${seed}` : `tint:${difficulty}:${seed}`);
  const st = SETTINGS[difficulty];
  return Array.from({ length: LEVELS }, (_, i) => {
    const level = i + 1;
    const size = difficulty === "normal" ? sizeFor(level) : Math.min(st.maxSize, 2 + Math.floor((level - 1) / st.sizeStep));
    const l = rng.range(0.5, 0.72);
    const delta = difficulty === "normal" ? deltaFor(level) : Math.max(st.floor, st.start * st.decay ** (level - 1));
    return {
      level,
      size,
      odd: rng.int(0, size * size - 1),
      l,
      c: rng.range(0.08, 0.16),
      h: rng.range(0, 360),
      // Odd tile is lighter or darker at random.
      delta: rng.next() < 0.5 ? delta : -delta,
    };
  });
}

export const css = (l: number, c: number, h: number) => `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${h.toFixed(1)})`;

export interface Find extends RoundOutcome {
  level: number;
}

/** 10 points per level found (finding level 20 is worth 200). */
export function scoreFind(level: number): Find {
  return { level, points: 10 * level, quality: Math.min(1, level / 30) };
}
