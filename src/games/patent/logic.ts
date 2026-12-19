import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { ITEMS, type Tier } from "./data";

/**
 * Patent: an invention or discovery, slide to the year. The timeline stretches recent decades
 * (where people know more) and the scoring forgives more years the further back it is.
 */

export const ROUNDS = 10;
export const ROUND_MS = 20_000;
export const MIN_YEAR = 1500;
export const MAX_YEAR = 2020;
const SPEED: SpeedCurve = { max: 50, windowMs: ROUND_MS, fastestMs: 2500, power: 1.3 };
/**
 * The timeline is piecewise linear: recent decades get more room (people know them better),
 * and every tick label is a round number at an even step.
 */
const KNOTS: [year: number, t: number][] = [
  [1500, 0],
  [1700, 0.15],
  [1800, 0.27],
  [1900, 0.5],
  [1950, 0.7],
  [2000, 0.92],
  [2020, 1],
];
export const TICKS = [1500, 1700, 1800, 1900, 1950, 2000];

/** Slider 0..1 to a year. */
export function toYear(t: number): number {
  const v = Math.min(1, Math.max(0, t));
  for (let i = 1; i < KNOTS.length; i++) {
    const [y0, t0] = KNOTS[i - 1]!;
    const [y1, t1] = KNOTS[i]!;
    if (v <= t1) return Math.round(y0 + ((v - t0) / (t1 - t0)) * (y1 - y0));
  }
  return MAX_YEAR;
}
/** Year to slider 0..1. */
export function toSlider(year: number): number {
  const y = Math.min(MAX_YEAR, Math.max(MIN_YEAR, year));
  for (let i = 1; i < KNOTS.length; i++) {
    const [y0, t0] = KNOTS[i - 1]!;
    const [y1, t1] = KNOTS[i]!;
    if (y <= y1) return t0 + ((y - y0) / (y1 - y0)) * (t1 - t0);
  }
  return 1;
}
/** How many years count as "close" for an event in this year: ~3 for the 1990s, ~23 for 1600. */
export const tolerance = (year: number) => Math.max(2, (2060 - year) * 0.05);

export interface Round {
  index: number;
  name: string;
  year: number;
  marks: string;
  tier: Tier;
}

const ERAS: [number, number][] = [
  [1500, 1799],
  [1800, 1899],
  [1900, 1949],
  [1950, 1989],
  [1990, 2020],
];

export function createRounds(seed: string): Round[] {
  const rng = createRng(`patent:${seed}`);
  // Two from each era, easy first, in a shuffled order so the timeline jumps around.
  const order = [...rng.shuffle([0, 1, 2, 3, 4]), ...rng.shuffle([0, 1, 2, 3, 4])];
  const tiers: Tier[] = [1, 1, 2, 1, 2, 2, 3, 2, 3, 3];
  const usedYears = new Set<number>();
  const usedNames = new Set<string>();
  return order.map((era, index) => {
    const [lo, hi] = ERAS[era]!;
    const want = tiers[index]!;
    const inEra = ITEMS.filter(([n, y]) => y >= lo && y <= hi && !usedNames.has(n) && !usedYears.has(y));
    // Early eras have few famous items, so accept the nearest tier available.
    const pool = [want, want === 1 ? 2 : want - 1, 3, 2, 1].map((t) => inEra.filter((r) => r[3] === t)).find((p) => p.length) ?? inEra;
    const [name, year, marks, tier] = rng.pick(pool);
    usedNames.add(name);
    usedYears.add(year);
    return { index, name, year, marks, tier };
  });
}

export interface Answer extends RoundOutcome {
  guess: number | null;
  /** signed, guess - year */
  off: number | null;
  closeness: number;
  bullseye: boolean;
  speed: number;
  multiplier: number;
}

export const BULLSEYE = 100;

export function scoreGuess(r: Round, guess: number | null, ms: number, streak: number): Answer {
  if (guess === null) return { guess, off: null, closeness: 0, bullseye: false, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const off = guess - r.year;
  const tol = tolerance(r.year);
  const closeness = Math.max(0, 1 - Math.abs(off) / (4 * tol));
  const bullseye = off === 0;
  const good = closeness >= 0.6;
  const speed = good ? speedBonus(ms, SPEED) : 0;
  const multiplier = good ? comboMultiplier(streak) : 1;
  const base = Math.round(300 * closeness ** 1.3) + (bullseye ? BULLSEYE : 0) + speed;
  return { guess, off, closeness, bullseye, speed, multiplier, points: Math.round(base * multiplier), quality: closeness };
}

export const keptCombo = (a: Answer) => a.closeness >= 0.6;
