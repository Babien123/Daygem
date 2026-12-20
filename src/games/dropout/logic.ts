import { comboMultiplier, speedBonus } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";

/*
 * Dropout: a one-bar groove of several instruments loops twice, then twice more with one
 * instrument gone. Which one went quiet? Every layer is a list of hits on a 16-step bar.
 * Notes are semitones from A4. Rounds add layers and put look-alike instruments side by side.
 */

export const ROUNDS = 10;
export const LIVES = 3;
export const STEPS = 16;
export const FULL_BARS = 2;
export const DROP_BARS = 2;

export const LAYERS = ["kick", "snare", "clap", "hats", "bass", "keys", "pad", "lead", "bell"] as const;
export type Layer = (typeof LAYERS)[number];

/** Pairs that sound alike; early rounds never use both. */
const ALIKE: [Layer, Layer][] = [
  ["snare", "clap"],
  ["keys", "pad"],
  ["lead", "bell"],
  ["kick", "bass"],
];

export interface Hit {
  step: number;
  /** semitones from A4 (pitched layers only) */
  notes: number[];
  /** length in steps */
  len: number;
}

export interface DropRound {
  /** the layers in the groove, in display order */
  layers: Layer[];
  missing: Layer;
  bpm: number;
  hits: Record<Layer, Hit[]>;
}

const COUNTS: Record<DifficultyId, number[]> = {
  easy: [3, 3, 3, 3, 4, 4, 4, 4, 4, 4],
  normal: [3, 3, 3, 4, 4, 4, 5, 5, 6, 6],
  hard: [4, 4, 5, 5, 5, 6, 6, 6, 7, 7],
};

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const semi = (tonic: number, deg: number) => tonic + Math.floor(deg / 7) * 12 + MAJOR[((deg % 7) + 7) % 7]!;
const chordOf = (tonic: number, deg: number) => [deg, deg + 2, deg + 4].map((d) => semi(tonic, d));

function pickLayers(rng: Rng, n: number, strict: boolean): Layer[] {
  const out: Layer[] = [];
  for (const l of rng.shuffle(LAYERS)) {
    if (out.length >= n) break;
    if (strict && ALIKE.some(([a, b]) => (a === l && out.includes(b)) || (b === l && out.includes(a)))) continue;
    out.push(l);
  }
  // A groove always has some drums in it.
  if (!out.some((l) => l === "kick" || l === "snare" || l === "clap" || l === "hats")) out[0] = "hats";
  return LAYERS.filter((l) => out.includes(l));
}

function buildHits(rng: Rng, tonic: number, layers: Layer[]): Record<Layer, Hit[]> {
  // Two chords per bar: I then one of IV, V or vi.
  const second = rng.pick([3, 4, 5]);
  const chordAt = (step: number) => (step < 8 ? 0 : second);
  const steps = (list: number[], f: (s: number) => number[] = () => [], len = 1): Hit[] => list.map((step) => ({ step, notes: f(step), len }));
  const has = (l: Layer) => layers.includes(l);
  const hits = {} as Record<Layer, Hit[]>;
  hits.kick = steps(rng.pick([[0, 8], [0, 6, 8], [0, 7, 10], [0, 4, 8, 12], [0, 3, 8, 11]]));
  hits.snare = steps(rng.pick([[4, 12], [4, 12, 15], [4, 11, 12]]));
  hits.clap = steps(has("snare") ? rng.pick([[6, 14], [12, 13], [7, 15]]) : rng.pick([[4, 12], [4, 12, 14]]));
  hits.hats = steps(rng.pick([[0, 2, 4, 6, 8, 10, 12, 14], [2, 6, 10, 14], [0, 2, 3, 4, 6, 8, 10, 11, 12, 14]]));
  hits.bass = steps(rng.pick([[0, 3, 6, 8, 11, 14], [0, 8, 10], [0, 2, 8, 10, 13], [0, 6, 8, 14]]), (s) => [chordOf(tonic, chordAt(s))[0]! - 24], 2);
  hits.keys = steps(rng.pick([[2, 6, 10, 14], [3, 6, 11, 14], [0, 3, 8, 11]]), (s) => chordOf(tonic, chordAt(s)));
  hits.pad = steps([0, 8], (s) => chordOf(tonic, chordAt(s)).map((n) => n - 12), 8);
  // Lead: a short riff on chord tones, an octave up.
  const leadSteps = rng.pick([[0, 2, 4, 7, 8, 10, 12], [0, 3, 6, 8, 11, 14], [1, 3, 4, 9, 11, 12], [0, 4, 6, 8, 12, 14]]);
  hits.lead = leadSteps.map((step) => {
    const c = chordOf(tonic, chordAt(step));
    return { step, notes: [rng.pick(c) + 12], len: 1 };
  });
  hits.bell = steps(rng.pick([[0, 8], [0, 6, 12], [4, 12]]), (s) => [rng.pick(chordOf(tonic, chordAt(s)).slice(1)) + 24], 6);
  return hits;
}

export function createRounds(seed: string, difficulty: DifficultyId = "normal"): DropRound[] {
  const rng = createRng(`dropout:${seed}:${difficulty}`);
  return COUNTS[difficulty].map((n, i) => {
    const layers = pickLayers(rng, n, n <= 4 && i < 6);
    const tonic = rng.int(-9, -2);
    const bpm = difficulty === "easy" ? rng.int(92, 98) : difficulty === "hard" ? rng.int(112, 124) : rng.int(100, 110);
    return { layers, missing: rng.pick(layers), bpm, hits: buildHits(rng, tonic, layers) };
  });
}

export const stepMs = (bpm: number) => 60000 / bpm / 4;
export const barMs = (bpm: number) => stepMs(bpm) * STEPS;
/** Length of one full listen: the full bars, then the bars with a layer missing. */
export const listenMs = (bpm: number) => barMs(bpm) * (FULL_BARS + DROP_BARS);

export interface Answer {
  right: boolean;
  ms: number;
  points: number;
  quality: number;
  speed: number;
  mult: number;
}

export const SPEED = { max: 100, windowMs: 7000, fastestMs: 600, power: 1.5 };

export function scoreAnswer(right: boolean, ms: number, streak: number, layers: number): Answer {
  if (!right) return { right, ms, points: 0, quality: 0, speed: 0, mult: 1 };
  const speed = speedBonus(ms, SPEED);
  const mult = comboMultiplier(streak);
  // Busier grooves are worth more: 3 layers 100, each extra layer +15.
  const base = 100 + Math.max(0, layers - 3) * 15;
  return { right, ms, speed, mult, points: Math.round((base + speed) * mult), quality: 0.5 + speed / 200 };
}
