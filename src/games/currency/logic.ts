import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { ENTRIES, type Entry, NAMES } from "./data";

/**
 * Currency: a country, four currencies, pick the one it pays with. Every fourth round flips it:
 * a currency used by only one country, pick that country.
 */

export const ROUNDS = 12;
export const ROUND_MS = 8000;
const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 600, power: 1.6 };
type Step = { tier: 1 | 2 | 3; reverse: boolean };
const PLAN: Step[] = [
  { tier: 1, reverse: false },
  { tier: 1, reverse: false },
  { tier: 1, reverse: false },
  { tier: 2, reverse: true },
  { tier: 2, reverse: false },
  { tier: 2, reverse: false },
  { tier: 2, reverse: false },
  { tier: 2, reverse: true },
  { tier: 3, reverse: false },
  { tier: 3, reverse: false },
  { tier: 3, reverse: true },
  { tier: 3, reverse: false },
];

export interface Round {
  index: number;
  tier: 1 | 2 | 3;
  /** false: country shown, pick the currency. true: currency shown, pick the country. */
  reverse: boolean;
  entry: Entry;
  options: string[];
  answer: string;
}

const EURO_SHARE = 0.25;

export function createRounds(seed: string): Round[] {
  const rng = createRng(`currency:${seed}`);
  const usedCountries = new Set<string>();
  const usedNames = new Set<string>();
  let euros = 0;
  return PLAN.map(({ tier, reverse }, index) => {
    let pool = ENTRIES.filter((e) => !usedCountries.has(e.country) && (reverse ? e.unique && e.tier <= tier + 1 && e.tier >= 2 : e.tier === tier));
    // Don't let one day be all euros or repeat a currency name too much.
    const fresh = pool.filter((e) => !usedNames.has(e.name) && (e.family !== "euro" || euros < 2));
    if (fresh.length) pool = fresh;
    // The euro is a big share of the list; keep it a minority of the rounds.
    if (!reverse && rng.next() > EURO_SHARE) {
      const noEuro = pool.filter((e) => e.family !== "euro");
      if (noEuro.length) pool = noEuro;
    }
    const entry = rng.pick(pool);
    usedCountries.add(entry.country);
    usedNames.add(entry.name);
    if (entry.family === "euro") euros++;
    if (reverse) {
      const near = rng.shuffle(ENTRIES.filter((e) => e.region === entry.region && e.country !== entry.country));
      const far = rng.shuffle(ENTRIES.filter((e) => e.region !== entry.region));
      const wrong: string[] = [];
      // The country whose currency is the trap is the most tempting wrong country.
      const trapCountry = entry.trap ? near.find((e) => e.name === entry.trap) : undefined;
      if (trapCountry) wrong.push(trapCountry.country);
      for (const e of [...near, ...far]) if (wrong.length < 3 && !wrong.includes(e.country)) wrong.push(e.country);
      return { index, tier, reverse, entry, answer: entry.country, options: rng.shuffle([entry.country, ...wrong]) };
    }
    const families = new Set([entry.family]);
    const wrong: string[] = [];
    const add = (name: string) => {
      const n = NAMES.find((x) => x.name === name);
      if (!n || families.has(n.family) || wrong.length >= 3) return;
      families.add(n.family);
      wrong.push(n.name);
    };
    if (entry.trap) add(entry.trap);
    for (const n of rng.shuffle(NAMES.filter((x) => x.region === entry.region))) add(n.name);
    for (const n of rng.shuffle(NAMES)) add(n.name);
    return { index, tier, reverse, entry, answer: entry.name, options: rng.shuffle([entry.name, ...wrong]) };
  });
}

export interface Answer extends RoundOutcome {
  picked: string | null;
  right: boolean;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: string | null, ms: number, streak: number): Answer {
  const right = picked === r.answer;
  if (!right) return { picked, right, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { picked, right, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}
