import { kmBetween } from "@/games/kit/atlas";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { CITIES, type City } from "@/games/pinpoint/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Nearer: a city and two others. Which one is closer to it, as the crow flies?
 * Great-circle distances, so the flat map can fool you (that's the fun).
 */

export const ROUNDS = 10;
export const ROUND_MS = 7_000;
export const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 600, power: 1.6 };

/** far / near, per round: obvious first, near ties at the end. */
export const BANDS: [number, number][] = [
  [2.6, 8],
  [2.0, 3.5],
  [1.7, 2.6],
  [1.5, 2.1],
  [1.38, 1.8],
  [1.28, 1.6],
  [1.2, 1.45],
  [1.14, 1.32],
  [1.09, 1.24],
  [1.05, 1.16],
];

export const ll = (c: City): [number, number] => [c.lon, c.lat];
export const km = (a: City, b: City) => kmBetween(ll(a), ll(b));

export interface Round {
  index: number;
  from: City;
  options: [City, City];
  km: [number, number];
  /** 0 or 1: the closer option. */
  answer: 0 | 1;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`nearer:${seed}`);
  const usedFrom = new Set<string>();
  const usedAny = new Map<string, number>();
  return BANDS.map(([lo, hi], index) => {
    const maxTier = index < 3 ? 1 : index < 6 ? 2 : 3;
    const fromPool = CITIES.filter((c) => c.tier <= Math.min(2, maxTier + 1) && !usedFrom.has(c.name));
    for (let attempt = 0; attempt < 20_000; attempt++) {
      const from = rng.pick(fromPool);
      const a = rng.pick(CITIES);
      const b = rng.pick(CITIES);
      if (a.tier > maxTier || b.tier > maxTier) continue;
      if (new Set([from.country, a.country, b.country]).size < 3) continue;
      if ((usedAny.get(a.name) ?? 0) + (usedAny.get(b.name) ?? 0) > 0 && attempt < 15_000) continue;
      const da = km(from, a);
      const db = km(from, b);
      const near = Math.min(da, db);
      const ratio = Math.max(da, db) / near;
      if (near < 400 || ratio < lo || ratio > hi) continue;
      usedFrom.add(from.name);
      for (const c of [from, a, b]) usedAny.set(c.name, (usedAny.get(c.name) ?? 0) + 1);
      return { index, from, options: [a, b], km: [Math.round(da), Math.round(db)], answer: da < db ? 0 : 1 };
    }
    throw new Error(`nearer: no round for band ${index}`);
  });
}

export interface Answer extends RoundOutcome {
  correct: boolean;
  picked: 0 | 1 | null;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: 0 | 1 | null, ms: number, streak: number): Answer {
  const correct = picked === r.answer;
  if (!correct) return { correct, picked, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, picked, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}
