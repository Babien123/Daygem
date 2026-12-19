import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/*
 * Rush or Drag: a drum groove plays. After one steady bar it quietly speeds up (rushes), slows
 * down (drags), or stays steady. Call it.
 *
 * The size of the change follows your ear: right answers make the next change smaller, wrong ones
 * make it bigger (a staircase, like a hearing test). Points grow as the change gets subtler, so
 * a sharp ear scores more than a fast thumb.
 */

export const ROUNDS = 15;
export const LIVES = 3;
export const REF_BEATS = 4;
export const RAMP_BEATS = 10;
export const BEATS = REF_BEATS + RAMP_BEATS;
export const START_CHANGE = 14;
export const MIN_CHANGE = 1.5;
export const MAX_CHANGE = 18;

export type Dir = "rush" | "steady" | "drag";
export type Groove = "rock" | "four" | "half";

export interface DriftRound {
  bpm: number;
  dir: Dir;
  groove: Groove;
}

export function createRounds(seed: string): DriftRound[] {
  const rng = createRng(`rushdrag:${seed}`);
  // A balanced deck: five of each, shuffled, no more than two of the same in a row.
  let dirs: Dir[] = [];
  for (let tries = 0; tries < 50; tries++) {
    dirs = rng.shuffle<Dir>(Array.from({ length: ROUNDS }, (_, i) => (["rush", "steady", "drag"] as const)[i % 3]!));
    if (!dirs.some((d, i) => i >= 2 && d === dirs[i - 1] && d === dirs[i - 2])) break;
  }
  return dirs.map((dir) => ({ dir, bpm: rng.int(88, 128), groove: rng.pick<Groove>(["rock", "four", "half"]) }));
}

/** The next change size (percent) after an answer. */
export function nextChange(change: number, right: boolean): number {
  const n = right ? change * 0.75 : change * 1.45;
  return Math.round(Math.min(MAX_CHANGE, Math.max(MIN_CHANGE, n)) * 10) / 10;
}

/** Tempo (bpm) at each beat: steady for the reference bar, then a smooth glide to the end tempo. */
export function tempoCurve(bpm: number, dir: Dir, change: number): number[] {
  const end = bpm * (1 + (dir === "rush" ? 1 : dir === "drag" ? -1 : 0) * (change / 100));
  return Array.from({ length: BEATS }, (_, k) => {
    if (k < REF_BEATS) return bpm;
    const x = (k - REF_BEATS + 1) / RAMP_BEATS;
    return bpm + (end - bpm) * x;
  });
}

/** Onset of every beat (ms from the first), plus where the groove ends. */
export function beatTimes(curve: readonly number[]): { beats: number[]; end: number } {
  const beats: number[] = [];
  let t = 0;
  for (const b of curve) {
    beats.push(t);
    t += 60_000 / b;
  }
  return { beats, end: t };
}

/** Base points grow as the change gets smaller: 100 at 14 %, about 200 at 3.5 %, 300 at 1.5 %. */
export function basePoints(change: number): number {
  return Math.round(100 * Math.sqrt(START_CHANGE / change));
}

export interface Answer {
  pick: Dir;
  right: boolean;
  change: number;
  points: number;
  quality: number;
  mult: number;
  base: number;
}

export function scoreAnswer(pick: Dir, dir: Dir, change: number, streak: number): Answer {
  const right = pick === dir;
  const base = basePoints(change);
  if (!right) return { pick, right, change, points: 0, quality: 0, mult: 1, base };
  const mult = comboMultiplier(streak);
  return { pick, right, change, points: Math.round(base * mult), quality: Math.min(1, 0.4 + (START_CHANGE - change) / (START_CHANGE - MIN_CHANGE) * 0.6), mult, base };
}
