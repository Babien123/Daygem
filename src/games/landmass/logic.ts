import countriesData from "@/games/data/countries.json";
import { comboMultiplier, type SpeedCurve, speedBonus } from "@/games/kit/scoring";
import { inShapeTheme, isWorld } from "@/games/kit/shape-themes";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Landmass: two countries, drawn the same size. Which one is really bigger?
 * The reveal snaps both to true scale on top of each other.
 * Areas and silhouettes come from Natural Earth via scripts/build-geo-data.mjs.
 * The closest band stays above 7%, since border data and published areas differ by a few percent.
 */

export interface Country {
  name: string;
  /** km² */
  area: number;
  /** SVG path in integer units, centred on the country's centroid (equal-area projection). */
  d: string;
  /** km per path unit */
  unit: number;
  /** [minX, minY, maxX, maxY] in path units */
  box: [number, number, number, number];
}

export const COUNTRIES = countriesData as Country[];
export const ROUNDS = 7;
export const ROUND_MS = 8_000;

export interface Round {
  index: number;
  a: Country;
  b: Country;
  /** 0 if a is bigger, 1 if b is bigger. */
  answer: 0 | 1;
  /** bigger / smaller, always ≥ 1 */
  ratio: number;
}

/** Size gap (bigger / smaller) per round: obvious at first, close at the end. */
export const BANDS: [number, number][] = [
  [2.5, 6],
  [1.8, 3],
  [1.5, 2.2],
  [1.3, 1.7],
  [1.18, 1.45],
  [1.12, 1.3],
  [1.07, 1.2],
];

export function createRounds(seed: string, theme?: string): Round[] {
  if (!isWorld(theme)) return themedRounds(seed, theme!);
  const rng = createRng(`landmass2:${seed}`);
  const used = new Set<string>();
  const rounds: Round[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    const [lo, hi] = BANDS[i]!;
    let pair: [Country, Country] | null = null;
    for (let attempt = 0; attempt < 8000 && !pair; attempt++) {
      const x = rng.pick(COUNTRIES);
      const y = rng.pick(COUNTRIES);
      if (x === y || used.has(x.name) || used.has(y.name)) continue;
      const r = Math.max(x.area, y.area) / Math.min(x.area, y.area);
      if (r >= lo && r <= hi) pair = [x, y];
    }
    if (!pair) throw new Error("No country pair found for band");
    // Coin flip for which side the bigger one goes on, so position gives nothing away.
    const [big, small] = pair[0].area >= pair[1].area ? pair : [pair[1], pair[0]];
    const bigFirst = rng.next() < 0.5;
    const a = bigFirst ? big : small;
    const b = bigFirst ? small : big;
    used.add(a.name);
    used.add(b.name);
    rounds.push({ index: i, a, b, answer: bigFirst ? 0 : 1, ratio: big.area / small.area });
  }
  return rounds;
}

/**
 * One continent: the same size-gap bands, but within the theme. A small theme may have no unused
 * pair inside a band; then the pair whose gap is closest to the band is used.
 */
function themedRounds(seed: string, theme: string): Round[] {
  const rng = createRng(`landmass2:${theme}:${seed}`);
  const pool = COUNTRIES.filter((c) => inShapeTheme(c.name, theme));
  const miss = (r: number, [lo, hi]: [number, number]) => (r < lo ? Math.log(lo / r) : r > hi ? Math.log(r / hi) : 0);
  // Greedy with restarts: near ties first (they are the hard ones to find), keep the line-up that
  // misses the bands least. Big themes hit every band on the first try.
  let best: Round[] = [];
  let bestCost = Infinity;
  for (let attempt = 0; attempt < 200 && bestCost > 0; attempt++) {
    const used = new Set<string>();
    const out: Round[] = [];
    let cost = 0;
    for (let index = ROUNDS - 1; index >= 0; index--) {
      const band = BANDS[index]!;
      const free = pool.filter((c) => !used.has(c.name));
      const pairs: [Country, Country, number][] = [];
      for (let i = 0; i < free.length; i++)
        for (let j = i + 1; j < free.length; j++) pairs.push([free[i]!, free[j]!, Math.max(free[i]!.area, free[j]!.area) / Math.min(free[i]!.area, free[j]!.area)]);
      const inside = pairs.filter((p) => miss(p[2], band) === 0);
      const pair = inside.length ? rng.pick(inside) : [...pairs].sort((x, y) => miss(x[2], band) - miss(y[2], band))[0]!;
      cost += miss(pair[2], band);
      const [big, small] = pair[0].area >= pair[1].area ? [pair[0], pair[1]] : [pair[1], pair[0]];
      const bigFirst = rng.next() < 0.5;
      const a = bigFirst ? big : small;
      const b = bigFirst ? small : big;
      used.add(a.name);
      used.add(b.name);
      out[index] = { index, a, b, answer: bigFirst ? 0 : 1, ratio: big.area / small.area };
    }
    if (cost < bestCost) {
      best = out;
      bestCost = cost;
    }
  }
  return best;
}

/*
 * Scoring, the same shape as Headcount:
 *   base   100 for the right country
 *   speed  up to 600, steep: answering in about a second pays most
 *   combo  x1.0 .. x1.5 for consecutive right answers
 */
export const BASE_POINTS = 100;
export const SPEED: SpeedCurve = { max: 600, windowMs: ROUND_MS, fastestMs: 600, power: 3 };

export interface Answer extends RoundOutcome {
  pick: 0 | 1 | null;
  correct: boolean;
  base: number;
  bonus: number;
  multiplier: number;
}

export function scoreAnswer(round: Round, pick: 0 | 1 | null, elapsedMs: number, streak = 0): Answer {
  if (pick === null || pick !== round.answer) {
    return { pick, correct: false, quality: 0, points: 0, base: 0, bonus: 0, multiplier: 1 };
  }
  const bonus = speedBonus(elapsedMs, SPEED);
  const multiplier = comboMultiplier(streak);
  const points = Math.round((BASE_POINTS + bonus) * multiplier);
  return { pick, correct: true, quality: 0.25 + 0.75 * (bonus / SPEED.max), points, base: BASE_POINTS, bonus, multiplier };
}

export function formatRatio(r: number): string {
  return r >= 10 ? r.toFixed(0) : r >= 3 ? r.toFixed(1) : r.toFixed(2);
}

export function formatArea(km2: number): string {
  if (km2 >= 1_000_000) return `${(km2 / 1_000_000).toFixed(2)} million km²`;
  return `${(Math.round(km2 / 1000) * 1000).toLocaleString("en-US")} km²`;
}

/** "about 40% bigger" for close pairs, "2.3× bigger" for clear ones. */
export function formatGap(ratio: number): string {
  if (ratio < 1.5) return `${Math.max(1, Math.round((ratio - 1) * 100))}% bigger`;
  return `${formatRatio(ratio)}× bigger`;
}
