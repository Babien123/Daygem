import { CITIES, type City, distanceKm } from "@/games/pinpoint/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Ballpark: how far apart are two cities, as the crow flies? Slide to your guess.
 * Distances are great-circle distances computed from the cities' coordinates.
 */

export const ROUNDS = 6;
export const ROUND_MS = 20_000;
export const MIN_KM = 100;
export const MAX_KM = 20_000;

/** Slider position 0..1 to km, on a log scale (equal steps feel equal). */
export const toKm = (v: number) => MIN_KM * (MAX_KM / MIN_KM) ** Math.min(1, Math.max(0, v));
export const toSlider = (km: number) => Math.log(km / MIN_KM) / Math.log(MAX_KM / MIN_KM);

export interface Round {
  index: number;
  a: City;
  b: City;
  km: number;
}

/** Distance bands so a day mixes neighbours, continents and the far side of the world. */
const BANDS: [number, number][] = [
  [300, 1500],
  [1500, 4000],
  [4000, 8000],
  [800, 3000],
  [8000, 13000],
  [12000, 19000],
];

export function createRounds(seed: string): Round[] {
  const rng = createRng(`ballpark:${seed}`);
  const known = CITIES.filter((c) => c.tier <= 2);
  const used = new Set<string>();
  return BANDS.map(([lo, hi], index) => {
    for (let k = 0; k < 400; k++) {
      const a = rng.pick(known);
      const b = rng.pick(known);
      if (a === b || a.country === b.country || used.has(a.name) || used.has(b.name)) continue;
      const km = distanceKm([a.lon, a.lat], [b.lon, b.lat]);
      if (km < lo || km > hi) continue;
      used.add(a.name);
      used.add(b.name);
      return { index, a, b, km };
    }
    throw new Error(`no city pair for ${lo}-${hi} km`);
  });
}

export interface Answer extends RoundOutcome {
  guessKm: number | null;
  /** signed: +0.12 = guessed 12% too far */
  off: number | null;
}

/** 1000 within 3%; then falls on the log ratio; nothing at twice (or half) the distance. */
export function scoreGuess(trueKm: number, guessKm: number | null): Answer {
  if (guessKm === null) return { guessKm, off: null, points: 0, quality: 0 };
  const ratio = Math.abs(Math.log(guessKm / trueKm));
  const off = guessKm / trueKm - 1;
  if (Math.abs(off) <= 0.03) return { guessKm, off, points: 1000, quality: 1 };
  const k = Math.max(0, 1 - ratio / Math.LN2);
  const points = Math.round(1000 * k ** 1.6);
  return { guessKm, off, points, quality: k };
}

export function roundKm(km: number): number {
  if (km < 1000) return Math.round(km / 10) * 10;
  return Math.round(km / 50) * 50;
}

export const formatKm = (km: number) => `${Math.round(km).toLocaleString("en-US")} km`;
