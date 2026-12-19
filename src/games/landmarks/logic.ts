import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { CITIES, COUNTRIES, LANDMARKS, type Landmark } from "./data";

/** Landmarks: a famous place, four countries. Get it, and where the city is clear, name the city for a bonus. */

export const ROUNDS = 10;
export const COUNTRY_MS = 9000;
export const CITY_MS = 6000;
const PLAN: (1 | 2 | 3)[] = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3];
const SPEED: SpeedCurve = { max: 100, windowMs: COUNTRY_MS, fastestMs: 700, power: 1.5 };
export const CITY_POINTS = 100;

export interface Round {
  index: number;
  landmark: Landmark;
  countries: string[];
  /** Empty when there is no city step. */
  cities: string[];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`landmarks:${seed}`);
  const usedCountries = new Set<string>();
  let cityRounds = 0;
  return PLAN.map((tier, index) => {
    let pool = LANDMARKS.filter((l) => l.tier === tier && !usedCountries.has(l.country));
    // Keep the city bonus in about half the rounds.
    const wantCity = cityRounds < Math.ceil((index + 1) / 2);
    const withCity = pool.filter((l) => !!l.city === wantCity);
    if (withCity.length) pool = withCity;
    if (!pool.length) pool = LANDMARKS.filter((l) => l.tier === tier);
    const landmark = rng.pick(pool);
    usedCountries.add(landmark.country);
    if (landmark.city) cityRounds++;
    const region = COUNTRIES[landmark.country]!;
    const wrong: string[] = [];
    if (landmark.trap) wrong.push(landmark.trap);
    const all = Object.keys(COUNTRIES).filter((c) => c !== landmark.country && !wrong.includes(c));
    for (const c of [...rng.shuffle(all.filter((c) => COUNTRIES[c] === region)), ...rng.shuffle(all)]) if (wrong.length < 3 && !wrong.includes(c)) wrong.push(c);
    const city = landmark.city;
    const cities = city ? rng.shuffle([city, ...rng.shuffle(CITIES[landmark.country]!.filter((c) => c !== city)).slice(0, 2)]) : [];
    return { index, landmark, countries: rng.shuffle([landmark.country, ...wrong]), cities };
  });
}

export interface Answer extends RoundOutcome {
  country: string | null;
  right: boolean;
  speed: number;
  city: string | null;
  cityRight: boolean;
  multiplier: number;
}

/** The whole round once the city is in (or skipped). Combo needs everything asked to be right. */
export function scoreRound(r: Round, country: string | null, ms: number, city: string | null, streak: number): Answer {
  const right = country === r.landmark.country;
  const speed = right ? speedBonus(ms, SPEED) : 0;
  const hasCity = r.cities.length > 0;
  const cityRight = right && hasCity && city === r.landmark.city;
  const clean = right && (!hasCity || cityRight);
  const multiplier = clean ? comboMultiplier(streak) : 1;
  const base = (right ? 100 + speed : 0) + (cityRight ? CITY_POINTS : 0);
  const quality = !right ? 0 : hasCity ? (cityRight ? 1 : 0.5) : 0.6 + (0.4 * speed) / SPEED.max;
  return { country, right, speed, city, cityRight, multiplier, points: Math.round(base * multiplier), quality };
}
