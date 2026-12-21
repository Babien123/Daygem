import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { COUNTRIES, type Country } from "./data";

/** Capitals: a country, four cities. Pick the capital before the clock runs out. */

export const ROUNDS = 10;
export const ROUND_MS = 8000;
const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 600, power: 1.6 };
/** Tier for each round: three easy, four medium, three hard. */
const PLAN: (1 | 2 | 3)[] = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3];

export interface Round {
  index: number;
  country: Country;
  options: string[];
}

export function createRounds(seed: string, theme?: string): Round[] {
  if (theme && theme !== "world") return themedRounds(seed, theme);
  const rng = createRng(`capitals:${seed}`);
  const used = new Set<string>();
  return PLAN.map((tier, index) => {
    const pool = COUNTRIES.filter((c) => c.tier === tier && !used.has(c.name));
    const country = rng.pick(pool);
    used.add(country.name);
    const wrong = new Set<string>();
    if (country.trap) wrong.add(country.trap);
    const near = rng.shuffle(COUNTRIES.filter((c) => c.region === country.region && c.name !== country.name));
    for (const c of near) if (wrong.size < 3) wrong.add(c.capital);
    return { index, country, options: rng.shuffle([country.capital, ...wrong]) };
  });
}

/** One region: easy to hard by tier (nearest tier when a tier runs out); decoys from the same region. */
function themedRounds(seed: string, theme: string): Round[] {
  const rng = createRng(`capitals:${theme}:${seed}`);
  const pool = COUNTRIES.filter((c) => c.region === theme);
  const left = rng.shuffle(pool.length >= ROUNDS ? pool : COUNTRIES);
  return PLAN.map((tier, index) => {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (Math.abs(left[i]!.tier - tier) < Math.abs(left[best]!.tier - tier)) best = i;
    const country = left.splice(best, 1)[0]!;
    const wrong = new Set<string>();
    if (country.trap) wrong.add(country.trap);
    for (const c of rng.shuffle(pool.filter((c) => c.name !== country.name))) if (wrong.size < 3) wrong.add(c.capital);
    return { index, country, options: rng.shuffle([country.capital, ...wrong]) };
  });
}

export interface Answer extends RoundOutcome {
  picked: string | null;
  right: boolean;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: string | null, ms: number, streak: number): Answer {
  const right = picked === r.country.capital;
  if (!right) return { picked, right, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { picked, right, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}
