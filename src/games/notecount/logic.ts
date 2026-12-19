import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/*
 * Note Count: a quick burst of notes plays. How many did you hear?
 *   level 0: 2 to 5 notes, nicely spaced
 *   level 1: 4 to 7 notes, faster and uneven
 *   level 2: 5 to 8 notes, quick, with repeated notes that blur together
 *   level 3: 5 to 9 notes, with one or two pairs played at once (a pair counts as two)
 * A burst's length doesn't give its count away: within a level, more notes means tighter spacing.
 * Pitches come from a pentatonic scale, so any burst sounds pleasant.
 */

export const ROUNDS = 12;
export const LIVES = 3;
export const MIN_ANSWER = 2;
export const MAX_ANSWER = 9;
export const NEAR_POINTS = 40;
export const SPEED = { max: 100, windowMs: 4000, fastestMs: 400, power: 1.5 };
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

export interface BurstNote {
  /** ms from the start of the burst */
  t: number;
  /** semitones from A4 */
  pitch: number;
}

export interface CountRound {
  level: 0 | 1 | 2 | 3;
  notes: BurstNote[];
  count: number;
  /** ms from the first to the last onset */
  length: number;
}

export function createRounds(seed: string): CountRound[] {
  const rng = createRng(`notecount:${seed}`);
  let prevCount = 0;
  return Array.from({ length: ROUNDS }, (_, r) => {
    const level = (r < 3 ? 0 : r < 6 ? 1 : r < 9 ? 2 : 3) as CountRound["level"];
    const [lo, hi] = ([[2, 5], [4, 7], [5, 8], [5, 9]] as const)[level];
    let count = rng.int(lo, hi);
    if (count === prevCount) count = count === hi ? lo + rng.int(0, 1) : count + 1;
    prevCount = count;
    const key = rng.int(-12, -5);
    // How many onsets (times): chords put two notes on one onset.
    const pairs = level === 3 ? Math.min(Math.floor(count / 3), rng.int(1, 2)) : 0;
    const onsets = count - pairs;
    // Total length is drawn per level, not per count, so a longer burst isn't always a bigger number.
    const length = level === 0 ? rng.int(700, 1200) : level === 1 ? rng.int(650, 950) : level === 2 ? rng.int(600, 850) : rng.int(650, 900);
    const minGap = [220, 110, 85, 105][level]!;
    const gaps: number[] = Array.from({ length: Math.max(0, onsets - 1) }, () => 0.7 + rng.next() * 0.6);
    const sum = gaps.reduce((a, b) => a + b, 0) || 1;
    let times = [0];
    gaps.forEach((g) => times.push(times[times.length - 1]! + Math.max(minGap, (g / sum) * length)));
    times = times.map((t) => Math.round(t));
    const pairAt = new Set(rng.shuffle(times.map((_, i) => i)).slice(0, pairs));
    const notes: BurstNote[] = [];
    let deg = rng.int(1, 5);
    times.forEach((t, i) => {
      // Level 2 repeats the same note often; elsewhere a gentle melodic wander.
      if (!(level === 2 && rng.next() < 0.55)) deg = Math.max(0, Math.min(PENTA.length - 2, deg + rng.pick([-2, -1, 1, 2])));
      notes.push({ t, pitch: key + PENTA[deg]! });
      if (pairAt.has(i)) notes.push({ t, pitch: key + PENTA[Math.min(PENTA.length - 1, deg + 2)]! - (deg + 2 >= PENTA.length ? 12 : 0) });
    });
    return { level, notes, count: notes.length, length: times[times.length - 1]! };
  });
}

export interface Answer {
  guess: number;
  right: boolean;
  near: boolean;
  points: number;
  quality: number;
  speed: number;
  mult: number;
}

export function scoreAnswer(guess: number, count: number, ms: number, streak: number): Answer {
  const right = guess === count;
  const near = !right && Math.abs(guess - count) === 1;
  if (!right) return { guess, right, near, points: near ? NEAR_POINTS : 0, quality: near ? 0.3 : 0, speed: 0, mult: 1 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  return { guess, right, near, speed, mult, points: Math.round((100 + speed) * mult), quality: 0.5 + speed / 200 };
}
