import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";

/*
 * Mood: hear a chord and say whether it sounds bright (major) or dark (minor).
 * Early chords are played note by note, then all at once, then turned around
 * (inversions) and played higher or lower. Notes are semitones from A4.
 */

export const ROUNDS = 12;
export const LIVES = 3;
export type Quality = "major" | "minor";

export interface Chord {
  quality: Quality;
  /** the notes, low to high, in semitones from A4 */
  notes: number[];
  /** play it note by note before the block chord */
  arpeggio: boolean;
  /** how long the block chord rings, seconds */
  dur: number;
}

export function chordNotes(root: number, quality: Quality, inversion: 0 | 1 | 2): number[] {
  const third = quality === "major" ? 4 : 3;
  const n = [root, root + third, root + 7];
  for (let i = 0; i < inversion; i++) n.push(n.shift()! + 12);
  return n;
}

export function createChords(seed: string): Chord[] {
  const rng = createRng(`mood:${seed}`);
  // Exactly half major, in a shuffled order, so guessing one answer can't pay.
  const qualities = rng.shuffle<Quality>([...Array(ROUNDS / 2).fill("major"), ...Array(ROUNDS / 2).fill("minor")]);
  return qualities.map((quality, i) => {
    const stage = i < 4 ? 0 : i < 8 ? 1 : 2;
    const root = rng.int(stage === 2 ? -16 : -12, stage === 2 ? 2 : -3);
    const inversion = (stage === 0 ? 0 : rng.int(0, 2)) as 0 | 1 | 2;
    return { quality, notes: chordNotes(root, quality, inversion), arpeggio: stage === 0, dur: stage === 2 ? 0.9 : 1.4 };
  });
}

export interface Answer {
  right: boolean;
  ms: number;
  points: number;
  quality: number;
  speed: number;
  mult: number;
}

export const SPEED = { max: 100, windowMs: 4000, fastestMs: 500, power: 1.6 };

export function scoreAnswer(right: boolean, ms: number, streak: number): Answer {
  if (!right) return { right, ms, points: 0, quality: 0, speed: 0, mult: 1 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  return { right, ms, speed, mult, points: Math.round((100 + speed) * mult), quality: 0.5 + speed / 200 };
}
