import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Echo: nine coloured tiles. Watch the sequence light up, then play it back.
 * Every level repeats the whole sequence plus one new tile. One mistake ends the run.
 * The sequence comes from the seed, so on a daily everyone faces the same one.
 */

export const TILES = 9;
/** Neighbours never share a hue family, so tiles are easy to tell apart. */
/** Nine jewel colours (violet, amber, cyan / ruby, emerald, sapphire / citrine, pink, pearl). */
export const ECHO_COLORS = ["#8b5cf6", "#f59e0b", "#22d3ee", "#f43f5e", "#34d399", "#3b82f6", "#facc15", "#ec4899", "#dbe4ff"];
/** Long enough that nobody runs out. */
export const SEQUENCE_LENGTH = 60;
/** You lose if you wait this long between taps. */
export const TAP_TIMEOUT_MS = 5000;

export function createSequence(seed: string): number[] {
  const rng = createRng(`echo:${seed}`);
  const seq: number[] = [];
  while (seq.length < SEQUENCE_LENGTH) {
    const t = rng.int(0, TILES - 1);
    // No tile twice in a row: a double flash reads as a glitch.
    if (t !== seq[seq.length - 1]) seq.push(t);
  }
  return seq;
}

/** Free play: Easy plays slower and forgives one mistake; Hard plays faster with less time per tap. */
export const SETTINGS: Record<DifficultyId, { speed: number; lives: number; tapMs: number }> = {
  easy: { speed: 1.3, lives: 2, tapMs: 6000 },
  normal: { speed: 1, lives: 1, tapMs: TAP_TIMEOUT_MS },
  hard: { speed: 0.68, lives: 1, tapMs: 3000 },
};

/** Playback gets a little quicker as the sequence grows. */
export function playbackTiming(level: number, difficulty: DifficultyId = "normal"): { onMs: number; gapMs: number } {
  const k = SETTINGS[difficulty].speed;
  return {
    onMs: Math.round(Math.max(280, 520 - (level - 1) * 18) * k),
    gapMs: Math.round(Math.max(110, 200 - (level - 1) * 7) * k),
  };
}

/*
 * Scoring, open-ended:
 *   level n completed   40 x n  (long sequences are worth much more)
 *   tempo bonus         up to 15 x n, for playing it back briskly (avg ≤ 350 ms per tap pays all of it)
 * A run that reaches level 10 scores about 2,200 to 3,000.
 */
export const LEVEL_POINTS = 40;
export const TEMPO_POINTS = 15;
const FAST_TAP_MS = 350;
const SLOW_TAP_MS = 1500;

export interface Level extends RoundOutcome {
  level: number;
  cleared: boolean;
  base: number;
  bonus: number;
}

export function scoreLevel(level: number, tapGapsMs: readonly number[]): Level {
  const avg = tapGapsMs.length ? tapGapsMs.reduce((a, b) => a + b, 0) / tapGapsMs.length : SLOW_TAP_MS;
  const t = Math.min(1, Math.max(0, (avg - FAST_TAP_MS) / (SLOW_TAP_MS - FAST_TAP_MS)));
  const base = LEVEL_POINTS * level;
  const bonus = Math.round(TEMPO_POINTS * level * (1 - t) ** 2);
  return { level, cleared: true, base, bonus, points: base + bonus, quality: 0.4 + 0.6 * (1 - t) };
}

export function failedLevel(level: number): Level {
  return { level, cleared: false, base: 0, bonus: 0, points: 0, quality: 0 };
}
