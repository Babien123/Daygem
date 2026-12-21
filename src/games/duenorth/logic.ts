import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { CITIES, type City } from "@/games/pinpoint/logic";
import { cityInTheme, isWorld } from "@/games/kit/shape-themes";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Due North: four cities from around the world. Put them in order, north to south.
 * Picked far apart in longitude, so you can't just read them off one coastline,
 * and closer together in latitude each round.
 */

export const ROUNDS = 6;
export const ROUND_MS = 15_000;
export const PER_PAIR = 50;
export const PERFECT_BONUS = 100;
export const SPEED: SpeedCurve = { max: 200, windowMs: ROUND_MS, fastestMs: 2000, power: 1.4 };
/** Latitude span of the four cities, per round (degrees). */
export const SPANS: [number, number][] = [
  [40, 70],
  [30, 45],
  [22, 34],
  [16, 26],
  [11, 19],
  [7, 13],
];
/** Neighbours in the order are at least this far apart, so coordinates can't be argued. */
export const MIN_GAP = 1.0;

export interface Round {
  index: number;
  /** In the order shown. */
  cities: City[];
  /** Indices into `cities`, north to south. */
  order: number[];
}

const lonGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

export function createRounds(seed: string, theme?: string): Round[] {
  if (!isWorld(theme)) return themedRounds(seed, theme!);
  const rng = createRng(`duenorth:${seed}`);
  const used = new Set<string>();
  return SPANS.map(([lo, hi], index) => {
    const maxTier = index < 2 ? 1 : index < 4 ? 2 : 3;
    const pool = CITIES.filter((c) => c.tier <= maxTier && !used.has(c.name));
    for (let attempt = 0; attempt < 40_000; attempt++) {
      const four = rng.shuffle(pool).slice(0, 4);
      if (new Set(four.map((c) => c.country)).size < 4) continue;
      const lats = four.map((c) => c.lat).sort((a, b) => b - a);
      const span = lats[0]! - lats[3]!;
      if (span < lo || span > hi) continue;
      if (lats.some((l, i) => i > 0 && lats[i - 1]! - l < MIN_GAP)) continue;
      let spread = true;
      for (let i = 0; i < 4 && spread; i++) for (let j = i + 1; j < 4; j++) if (lonGap(four[i]!.lon, four[j]!.lon) < 12) spread = false;
      if (!spread) continue;
      for (const c of four) used.add(c.name);
      const order = four.map((_, i) => i).sort((a, b) => four[b]!.lat - four[a]!.lat);
      return { index, cities: four, order };
    }
    throw new Error(`duenorth: no round ${index}`);
  });
}

/**
 * One continent. A continent covers far fewer degrees of latitude than the world, so the spans
 * shrink with it, the longitude spread asks for less, and every tier is allowed after round 2.
 * If a round can't be built, its span widens until it can.
 */
function themedRounds(seed: string, theme: string): Round[] {
  const rng = createRng(`duenorth:${theme}:${seed}`);
  const all = CITIES.filter((c) => cityInTheme(c, theme));
  const lats = all.map((c) => c.lat);
  const scale = Math.min(1, (Math.max(...lats) - Math.min(...lats)) / 100);
  const used = new Set<string>();
  return SPANS.map(([lo, hi], index) => {
    const free = all.filter((c) => !used.has(c.name));
    const easy = free.filter((c) => c.tier <= (index < 2 ? 2 : 3));
    const pool = easy.length >= 16 ? easy : free;
    for (let widen = 1; widen < 30; widen *= 1.25) {
      const min = (lo * scale) / widen;
      const max = hi * scale * widen;
      for (let attempt = 0; attempt < 6000; attempt++) {
        const four = rng.shuffle(pool).slice(0, 4);
        // Four different countries, unless the theme has run short (then only different cities).
        if (four.length < 4 || (widen < 10 && new Set(four.map((c) => c.country)).size < 4)) continue;
        const l = four.map((c) => c.lat).sort((a, b) => b - a);
        const span = l[0]! - l[3]!;
        if (span < min || span > max) continue;
        if (l.some((x, i) => i > 0 && l[i - 1]! - x < MIN_GAP)) continue;
        let spread = true;
        for (let i = 0; i < 4 && spread; i++) for (let j = i + 1; j < 4; j++) if (lonGap(four[i]!.lon, four[j]!.lon) < 3) spread = false;
        if (!spread) continue;
        for (const c of four) used.add(c.name);
        const order = four.map((_, i) => i).sort((a, b) => four[b]!.lat - four[a]!.lat);
        return { index, cities: four, order };
      }
    }
    throw new Error(`duenorth: no themed round ${index} for ${theme}`);
  });
}

export interface Answer extends RoundOutcome {
  /** The player's order, indices into cities, north first. */
  guess: number[];
  pairs: number;
  perfect: boolean;
  speed: number;
  multiplier: number;
}

/** Pairs the player put the right way round, of 6. */
export function rightPairs(r: Round, guess: number[]): number {
  let n = 0;
  for (let i = 0; i < guess.length; i++)
    for (let j = i + 1; j < guess.length; j++) if (r.cities[guess[i]!]!.lat > r.cities[guess[j]!]!.lat) n++;
  return n;
}

export function scoreGuess(r: Round, guess: number[] | null, ms: number, streak: number): Answer {
  if (!guess || guess.length < 4) return { guess: guess ?? [], pairs: 0, perfect: false, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const pairs = rightPairs(r, guess);
  const perfect = pairs === 6;
  const speed = perfect ? speedBonus(ms, SPEED) : 0;
  const multiplier = perfect ? comboMultiplier(streak) : 1;
  const base = pairs * PER_PAIR + (perfect ? PERFECT_BONUS : 0);
  return { guess, pairs, perfect, speed, multiplier, points: Math.round((base + speed) * multiplier), quality: perfect ? 1 : pairs / 6 / 1.5 };
}

export const latLabel = (lat: number) => `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? "N" : "S"}`;
