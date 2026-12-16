import { geoDistance, geoEqualEarth } from "d3-geo";
import citiesData from "@/games/data/cities.json";
import worldData from "@/games/data/world.json";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Pinpoint: a blank world map and a city. Drop the pin.
 * Cities are verified against country borders by scripts/check-cities.mjs.
 */

export interface City {
  name: string;
  country: string;
  lat: number;
  lon: number;
  tier: 1 | 2 | 3;
}

export const CITIES = citiesData as City[];
export const WORLD = worldData as { width: number; height: number; scale: number; translate: [number, number]; countries: { name: string; d: string }[] };
export const ROUNDS = 6;
export const ROUND_MS = 15_000;
const TIERS: City["tier"][] = [1, 1, 2, 2, 3, 3];
const EARTH_R = 6371.0088;

/** The exact projection the map paths were drawn with. */
export function mapProjection() {
  return geoEqualEarth().scale(WORLD.scale).translate(WORLD.translate);
}

export interface Round {
  index: number;
  city: City;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`pinpoint:${seed}`);
  const used = new Set<string>();
  const usedCountries = new Set<string>();
  return TIERS.map((tier, index) => {
    const pool = CITIES.filter((c) => c.tier === tier && !used.has(c.name) && !usedCountries.has(c.country));
    const city = rng.pick(pool);
    used.add(city.name);
    usedCountries.add(city.country);
    return { index, city };
  });
}

export function distanceKm(a: [number, number], b: [number, number]): number {
  return geoDistance(a, b) * EARTH_R;
}

/*
 * Scoring, open-ended like the other games:
 *   accuracy  up to 500, falling on a log curve: ~360 at 100 km, ~250 at 300 km, 0 beyond 2,500 km
 *   speed     up to 400 x accuracy (fast only pays when close)
 *   combo     x1.0 .. x1.5 for consecutive answers within 300 km
 */
export const ACCURACY_MAX = 500;
export const SPEED_MAX = 400;
const ZERO_KM = 2500;
const SOFT_KM = 50;
export const ON_TARGET_KM = 300;

export interface Answer extends RoundOutcome {
  /** [lon, lat] of the pin, or null when no pin was placed */
  pin: [number, number] | null;
  km: number | null;
  accuracy: number;
  accuracyPoints: number;
  speedPoints: number;
  multiplier: number;
  onTarget: boolean;
}

export function accuracyAt(km: number): number {
  return Math.max(0, 1 - Math.log(1 + km / SOFT_KM) / Math.log(1 + ZERO_KM / SOFT_KM));
}

export function scoreAnswer(round: Round, pin: [number, number] | null, elapsedMs: number, streak = 0): Answer {
  if (!pin) return { pin, km: null, quality: 0, points: 0, accuracy: 0, accuracyPoints: 0, speedPoints: 0, multiplier: 1, onTarget: false };
  const km = distanceKm(pin, [round.city.lon, round.city.lat]);
  const accuracy = accuracyAt(km);
  const accuracyPoints = Math.round(ACCURACY_MAX * accuracy);
  const t = Math.min(1, Math.max(0, (elapsedMs - 1500) / (ROUND_MS - 1500)));
  const speedPoints = Math.round(SPEED_MAX * (1 - t) ** 3 * accuracy);
  const onTarget = km <= ON_TARGET_KM;
  const multiplier = onTarget ? Math.min(1.5, 1 + streak * 0.1) : 1;
  return {
    pin,
    km,
    quality: accuracy,
    points: Math.round((accuracyPoints + speedPoints) * multiplier),
    accuracy,
    accuracyPoints,
    speedPoints,
    multiplier,
    onTarget,
  };
}

export function onTargetStreak(answers: readonly Answer[]): number {
  let n = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i]!.onTarget; i--) n++;
  return n;
}

export function formatKm(km: number): string {
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km).toLocaleString("en-US")} km`;
}
