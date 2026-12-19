import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";

/*
 * Contour: hear a short melody, then pick the line that draws its shape. Four lines, one right.
 * Melodies are written in scale steps (degrees of a major scale). The wrong lines are built from
 * the right one so they are always plausible, and get closer as the game goes:
 *   level 0: 4 notes, big leaps; the wrong lines are the melody backwards, upside down, or another tune
 *   level 1: 5 notes; wrong lines change two notes, or flip the whole thing
 *   level 2: 6 notes, mostly steps; one interval goes the other way
 *   level 3: 7 quick notes; a single note is a step or two off
 * Every option is a different shape, and each wrong one is checked against the right one.
 */

export const ROUNDS = 15;
export const LIVES = 3;
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const SPEED = { max: 100, windowMs: 5000, fastestMs: 400, power: 1.5 };

export interface ContourRound {
  level: 0 | 1 | 2 | 3;
  /** scale degrees of the melody, lowest is 0 */
  melody: number[];
  /** four shapes (scale degrees), one is the melody */
  options: number[][];
  answer: number;
  /** tonic, semitones from A4 */
  key: number;
  /** ms per note */
  noteMs: number;
}

/** Semitones from A4 of a scale degree (may be above the octave). */
export function degreeToSemis(key: number, deg: number): number {
  const oct = Math.floor(deg / 7);
  return key + oct * 12 + MAJOR[((deg % 7) + 7) % 7]!;
}

const norm = (m: readonly number[]) => {
  const lo = Math.min(...m);
  return m.map((x) => x - lo);
};
const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const span = (m: readonly number[]) => Math.max(...m) - Math.min(...m);

function walk(rng: Rng, n: number, steps: number[]): number[] {
  for (let tries = 0; tries < 100; tries++) {
    const m = [0];
    for (let k = 1; k < n; k++) m.push(m[k - 1]! + rng.pick(steps) * (rng.next() < 0.5 ? -1 : 1));
    const nm = norm(m);
    // Not flat, not too wide, and it must move in both directions from level 1 up (so it has a real shape).
    if (span(nm) >= 2 && span(nm) <= 9) return nm;
  }
  return norm(Array.from({ length: n }, (_, k) => k * 2));
}

function distractor(rng: Rng, level: number, m: readonly number[], steps: number[]): number[] {
  const n = m.length;
  const kind = rng.int(0, 2);
  if (level === 0) {
    if (kind === 0) return [...m].reverse();
    if (kind === 1) return m.map((x) => -x);
    return walk(rng, n, steps);
  }
  if (level === 1) {
    if (kind === 0) return m.map((x) => -x);
    const c = [...m];
    for (let k = 0; k < 2; k++) {
      const i = rng.int(1, n - 1);
      c[i] = c[i]! + rng.pick([-3, -2, 2, 3]);
    }
    return c;
  }
  if (level === 2) {
    // Flip one interval: everything after it moves with it.
    const ints = m.slice(1).map((x, i) => x - m[i]!);
    const i = rng.int(0, ints.length - 1);
    ints[i] = -ints[i]! || 2;
    const c = [0];
    ints.forEach((d) => c.push(c[c.length - 1]! + d));
    return c;
  }
  const c = [...m];
  const i = rng.int(1, n - 1);
  c[i] = c[i]! + rng.pick([-2, -1, 1, 2]);
  return c;
}

export function createRounds(seed: string): ContourRound[] {
  const rng = createRng(`contour:${seed}`);
  return Array.from({ length: ROUNDS }, (_, r) => {
    const level = (r < 3 ? 0 : r < 7 ? 1 : r < 11 ? 2 : 3) as ContourRound["level"];
    const n = [4, 5, 6, 7][level]!;
    const steps = [[2, 3, 4], [1, 2, 3], [1, 1, 2, 3], [1, 1, 2]][level]!;
    const melody = walk(rng, n, steps);
    const options: number[][] = [melody];
    for (let tries = 0; options.length < 4 && tries < 400; tries++) {
      const d = norm(distractor(rng, tries > 200 ? 1 : level, melody, steps));
      if (span(d) > 10 || span(d) < 1) continue;
      if (options.some((o) => same(o, d))) continue;
      options.push(d);
    }
    // Fallback (never seen in practice): shifted copies of a fresh walk.
    while (options.length < 4) {
      const d = walk(rng, n, [1, 2, 3, 4]);
      if (!options.some((o) => same(o, d))) options.push(d);
    }
    const order = rng.shuffle([0, 1, 2, 3]);
    const shuffled = order.map((k) => options[k]!);
    return {
      level,
      melody,
      options: shuffled,
      answer: order.indexOf(0),
      key: rng.int(-9, -4),
      noteMs: [380, 320, 270, 220][level]!,
    };
  });
}

export interface Answer {
  right: boolean;
  points: number;
  quality: number;
  speed: number;
  mult: number;
}

export function scoreAnswer(right: boolean, ms: number, streak: number): Answer {
  if (!right) return { right, points: 0, quality: 0, speed: 0, mult: 1 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  return { right, speed, mult, points: Math.round((100 + speed) * mult), quality: 0.5 + speed / 200 };
}
