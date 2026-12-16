import { createRng } from "@/platform/rng";

/*
 * Clapback: hear a rhythm, then tap it back. Patterns sit on a grid of eighth
 * notes (later sixteenths). A count-in comes before both the listen and the
 * tap-back, so you always know where beat one is.
 */

export const ROUNDS = 6;
export const COUNT_IN = 4;
export const PERFECT_MS = 25;
export const ZERO_MS = 150;
export const HIT_POINTS = 100;
export const EXTRA_PENALTY = 30;

export interface Pattern {
  bpm: number;
  /** grid steps per beat: 2 = eighths, 4 = sixteenths */
  sub: number;
  /** length in steps */
  steps: number;
  /** which steps have a clap */
  hits: number[];
}

export function createPatterns(seed: string): Pattern[] {
  const rng = createRng(`clapback:${seed}`);
  return Array.from({ length: ROUNDS }, (_, i) => {
    const sub = i < 4 ? 2 : 4;
    const steps = sub === 2 ? (i < 2 ? 8 : 16) : 16;
    const bpm = sub === 2 ? rng.int(92, 108) : rng.int(72, 84);
    const count = Math.min(steps - 2, (i < 2 ? 4 : i < 4 ? 6 : 7) + rng.int(0, 2));
    let hits: number[] = [];
    for (let k = 0; k < 200; k++) {
      const set = new Set<number>([0]);
      while (set.size < count) {
        // Favour on-beats a little so patterns feel musical.
        const s = rng.int(0, steps - 1);
        if (s % sub === 0 || rng.next() < 0.7) set.add(s);
      }
      hits = [...set].sort((a, b) => a - b);
      // At least one off-beat after round one, and no three-in-a-row runs of sixteenths.
      const offbeat = hits.some((h) => h % sub !== 0);
      const run = hits.some((h, j) => hits[j + 1] === h + 1 && hits[j + 2] === h + 2);
      if ((i === 0 || offbeat) && !run) break;
    }
    return { bpm, sub, steps, hits };
  });
}

export const stepMs = (p: Pattern) => 60_000 / p.bpm / p.sub;

export function hitPoints(errMs: number): number {
  const e = Math.abs(errMs);
  if (e <= PERFECT_MS) return HIT_POINTS;
  if (e >= ZERO_MS) return 0;
  return Math.round(HIT_POINTS * (1 - (e - PERFECT_MS) / (ZERO_MS - PERFECT_MS)) ** 1.3);
}

export interface Clap {
  err: number | null;
  points: number;
}
export interface Take {
  claps: Clap[];
  extra: number;
  points: number;
  quality: number;
}

/**
 * Match taps to expected clap times (ms). Each tap goes to the nearest clap
 * within half a step; taps that match nothing, or a clap already taken, are extras.
 */
export function scoreTake(expected: readonly number[], taps: readonly number[], step: number): Take {
  const errs: (number | null)[] = expected.map(() => null);
  let extra = 0;
  for (const t of taps) {
    let best = -1;
    let bestD = Infinity;
    expected.forEach((e, i) => {
      const d = Math.abs(t - e);
      if (d < bestD) [best, bestD] = [i, d];
    });
    if (best >= 0 && bestD <= step / 2 && errs[best] === null) errs[best] = t - expected[best]!;
    else extra++;
  }
  const claps = errs.map((err) => ({ err, points: err === null ? 0 : hitPoints(err) }));
  const raw = claps.reduce((a, c) => a + c.points, 0);
  const points = Math.max(0, raw - extra * EXTRA_PENALTY);
  return { claps, extra, points, quality: points / (HIT_POINTS * expected.length) };
}
