import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";

/*
 * Sour Note: a short tune plays over soft chords. One note is a semitone off, out of the key.
 * Find it on the timeline. Times are in beats, pitches in semitones from A4; `deg` is the
 * scale degree the tune meant to play (0 = the key note), which is what the timeline draws.
 */

export const ROUNDS = 10;
export const LIVES = 3;
export const BARS_BEATS = 8;

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const semiOf = (tonic: number, deg: number) => tonic + Math.floor(deg / 7) * 12 + MAJOR[((deg % 7) + 7) % 7]!;
const inKey = (tonic: number, semi: number) => MAJOR.includes((((semi - tonic) % 12) + 12) % 12);

export interface Note {
  t: number;
  dur: number;
  deg: number;
  /** what plays (the wrong note is moved a semitone) */
  semi: number;
}

export interface Chord {
  t: number;
  dur: number;
  semis: number[];
}

export interface SourRound {
  tonic: number;
  bpm: number;
  notes: Note[];
  chords: Chord[];
  wrong: number;
  /** what the wrong note should have been */
  rightSemi: number;
  level: number;
}

const RHYTHMS: number[][][] = [
  // level 0: plain
  [
    [1, 1, 2, 1, 1, 2],
    [1, 1, 1, 1, 1, 1, 2],
    [2, 1, 1, 1, 1, 2],
  ],
  // level 1: a few quick notes
  [
    [1, 0.5, 0.5, 1, 1, 1, 1, 2],
    [1.5, 0.5, 1, 1, 1.5, 0.5, 2],
    [1, 1, 0.5, 0.5, 1, 1, 1, 2],
  ],
  // level 2: busy
  [
    [0.5, 0.5, 1, 1, 1, 0.5, 0.5, 1, 2],
    [0.5, 0.5, 0.5, 0.5, 1, 1, 0.5, 0.5, 1, 2],
    [1, 0.5, 0.5, 0.5, 0.5, 1, 0.5, 0.5, 0.5, 0.5, 2],
  ],
];

const PROGRESSIONS = [
  [0, 4, 5, 3],
  [0, 3, 4, 0],
  [0, 5, 3, 4],
  [0, 3, 0, 4],
  [5, 3, 0, 4],
];

const LEVELS: Record<DifficultyId, number[]> = {
  easy: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
  normal: [0, 0, 0, 1, 1, 1, 1, 2, 2, 2],
  hard: [1, 1, 1, 2, 2, 2, 2, 2, 2, 2],
};

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): SourRound[] {
  const rng = createRng(`sour:${seed}:${difficulty}`);
  return LEVELS[difficulty].map((level, i) => {
    const tonic = rng.int(-9, -3);
    const base = difficulty === "easy" ? 80 : difficulty === "hard" ? 100 : 88;
    const bpm = base + (i >= 7 ? 8 : 0) + rng.int(0, 4);
    const prog = rng.pick(PROGRESSIONS);
    const chords: Chord[] = prog.map((d, k) => ({ t: k * 2, dur: 2, semis: [d, d + 2, d + 4].map((x) => semiOf(tonic, x) - 12) }));
    const chordDegs = (t: number) => {
      const d = prog[Math.min(3, Math.floor(t / 2))]!;
      return [d, d + 2, d + 4].flatMap((x) => [x % 7, (x % 7) + 7]);
    };
    const rhythm = rng.pick(RHYTHMS[level]!);
    const notes: Note[] = [];
    let t = 0;
    let deg = rng.pick(chordDegs(0).filter((d) => d >= 2 && d <= 7));
    for (const dur of rhythm) {
      if (notes.length > 0) {
        if (Number.isInteger(t) && t % 2 === 0) {
          // On a chord change, land on a chord tone near the last note.
          const options = chordDegs(t).filter((d) => d >= 0 && d <= 9 && Math.abs(d - deg) <= 4 && d !== deg);
          deg = options.length ? rng.pick(options) : deg;
        } else {
          const step = rng.pick([-2, -1, -1, 1, 1, 2]);
          deg = Math.max(0, Math.min(9, deg + step));
        }
      }
      // The tune ends at home.
      if (notes.length === rhythm.length - 1) deg = Math.abs(deg - 7) < Math.abs(deg) ? 7 : 0;
      notes.push({ t, dur, deg, semi: semiOf(tonic, deg) });
      t += dur;
    }
    // Which note goes sour: never the first (it sets the key). Early on, only long notes.
    const minDur = level === 0 || difficulty === "easy" ? 1 : level === 1 ? 0.5 : 0;
    const candidates = notes.map((n, k) => k).filter((k) => k > 0 && notes[k]!.dur >= minDur && (level < 2 || k < notes.length - 1 || rng.next() < 0.3));
    const wrong = rng.pick(candidates);
    const n = notes[wrong]!;
    const shifts = [-1, 1].filter((d) => !inKey(tonic, n.semi + d));
    const shift = rng.pick(shifts);
    notes[wrong] = { ...n, semi: n.semi + shift };
    return { tonic, bpm, notes, chords, wrong, rightSemi: n.semi, level };
  });
}

export const beatMs = (bpm: number) => 60000 / bpm;
export const tuneMs = (r: SourRound) => BARS_BEATS * beatMs(r.bpm);

export interface Answer {
  right: boolean;
  ms: number;
  points: number;
  quality: number;
  speed: number;
  mult: number;
}

/** Speed counts from the moment the sour note starts. */
export const SPEED = { max: 100, windowMs: 6000, fastestMs: 450, power: 1.4 };

export function scoreAnswer(right: boolean, ms: number, streak: number): Answer {
  if (!right) return { right, ms, points: 0, quality: 0, speed: 0, mult: 1 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  return { right, ms, speed, mult, points: Math.round((100 + speed) * mult), quality: 0.5 + speed / 200 };
}

export { inKey as isInKey };
