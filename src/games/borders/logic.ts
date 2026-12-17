import { ATLAS, ATLAS_BY_NAME, type AtlasCountry } from "@/games/kit/atlas";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Borders: one country is lit up on an unlabelled map. Tap every country that touches it.
 * Neighbours come from shared border lines in the Natural Earth map, so they match what you see.
 */

export const ROUNDS = 6;
export const ROUND_MS = 25_000;
export const MAX_MISSES = 3;
export const PER_NEIGHBOUR = 60;
export const CLEAR_BONUS = 120;
export const SPEED: SpeedCurve = { max: 240, windowMs: ROUND_MS, fastestMs: 2500, power: 1.4 };

/** Never in a round: disputed or tiny on this map. */
const SKIP = new Set(["W. Sahara", "Somaliland", "Kosovo", "N. Cyprus", "Palestine"]);
/** Neighbours this small are too fiddly to tap on a phone: they're shown for free. */
export const TINY_KM2 = 9000;

/** Boxes that don't touch mean an overseas border (French Guiana and Brazil): leave those out. */
function near(a: AtlasCountry, b: AtlasCountry): boolean {
  const g = 4;
  return a.box[0] - g <= b.box[2] && b.box[0] - g <= a.box[2] && a.box[1] - g <= b.box[3] && b.box[1] - g <= a.box[3];
}

export interface Candidate {
  country: AtlasCountry;
  /** Neighbours to find. */
  neighbours: AtlasCountry[];
  /** Tiny neighbours, labelled from the start and worth nothing. */
  given: AtlasCountry[];
}

export const CANDIDATES: Candidate[] = ATLAS.flatMap((country): Candidate[] => {
  if (SKIP.has(country.name) || country.area < 20_000) return [];
  const all = country.nb.map((n) => ATLAS_BY_NAME.get(n)!);
  if (all.some((n) => SKIP.has(n.name) || !near(country, n))) return [];
  const neighbours = all.filter((n) => n.area >= TINY_KM2);
  if (neighbours.length < 2 || neighbours.length > 9) return [];
  return [{ country, neighbours, given: all.filter((n) => n.area < TINY_KM2) }];
});

/** Round by round: famous big countries first, then smaller or busier ones. */
const BANDS: { minArea: number; maxArea: number; nb: [number, number] }[] = [
  { minArea: 300_000, maxArea: 1e9, nb: [2, 5] },
  { minArea: 300_000, maxArea: 1e9, nb: [3, 6] },
  { minArea: 150_000, maxArea: 1e9, nb: [4, 7] },
  { minArea: 80_000, maxArea: 1_500_000, nb: [4, 8] },
  { minArea: 40_000, maxArea: 800_000, nb: [5, 9] },
  { minArea: 20_000, maxArea: 600_000, nb: [5, 9] },
];

export interface Round {
  index: number;
  country: AtlasCountry;
  neighbours: AtlasCountry[];
  given: AtlasCountry[];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`borders:${seed}`);
  const used = new Set<string>();
  return BANDS.map((b, index) => {
    const fits = (c: Candidate) => !used.has(c.country.name) && c.country.area >= b.minArea && c.country.area < b.maxArea && c.neighbours.length >= b.nb[0] && c.neighbours.length <= b.nb[1];
    const pool = CANDIDATES.filter(fits);
    const pick = rng.pick(pool.length ? pool : CANDIDATES.filter((c) => !used.has(c.country.name)));
    used.add(pick.country.name);
    return { index, country: pick.country, neighbours: pick.neighbours, given: pick.given };
  });
}

export interface Answer extends RoundOutcome {
  found: number;
  total: number;
  misses: number;
  cleared: boolean;
  basePoints: number;
  speed: number;
  multiplier: number;
}

/** found/misses at the end of the round; ms = time to clear (ignored if not cleared). */
export function scoreRound(r: Round, found: number, misses: number, ms: number, streak: number): Answer {
  const total = r.neighbours.length;
  const cleared = found === total;
  const basePoints = found * PER_NEIGHBOUR + (cleared ? CLEAR_BONUS : 0);
  const speed = cleared ? speedBonus(ms, SPEED) : 0;
  const multiplier = cleared ? comboMultiplier(streak) : 1;
  const points = Math.round((basePoints + speed) * multiplier);
  const quality = cleared ? (misses === 0 ? 1 : 0.75) : (found / total) * 0.6;
  return { found, total, misses, cleared, basePoints, speed, multiplier, points, quality };
}
