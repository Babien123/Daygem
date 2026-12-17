import { ATLAS } from "@/games/kit/atlas";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { COUNTRIES, type Country } from "@/games/landmass/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Shape Rush: country silhouettes, one after another, for 45 seconds. Two names each; tap the right one.
 * The first few are big and famous with a far-away decoy; then the decoy comes from the same continent.
 */

export const GAME_MS = 45_000;
export const PENALTY_MS = 1_000;
export const SPEED: SpeedCurve = { max: 60, windowMs: 3_000, fastestMs: 450, power: 1.5 };
/** From this card on, the decoy is from the same continent. */
export const HARD_FROM = 6;

const contOf = new Map(ATLAS.map((c) => [c.name, c.cont]));
const labelOf = new Map(ATLAS.map((c) => [c.name, c.label]));
export const continentOf = (c: Country) => contOf.get(c.name) ?? "";
export const labelFor = (c: Country) => labelOf.get(c.name) ?? c.name;

export interface Card {
  country: Country;
  /** [left, right] */
  options: [Country, Country];
}

export function createDeck(seed: string): Card[] {
  const rng = createRng(`shaperush:${seed}`);
  const famous = rng.shuffle(COUNTRIES.filter((c) => c.area >= 400_000)).slice(0, HARD_FROM);
  const rest = rng.shuffle(COUNTRIES.filter((c) => !famous.includes(c)));
  return [...famous, ...rest].map((country, i) => {
    const cont = continentOf(country);
    const near = COUNTRIES.filter((c) => c !== country && cont && continentOf(c) === cont);
    const far = COUNTRIES.filter((c) => c !== country && continentOf(c) !== cont);
    const decoy = rng.pick(i >= HARD_FROM && near.length ? near : far);
    return { country, options: rng.next() < 0.5 ? [country, decoy] : [decoy, country] };
  });
}

export interface Answer extends RoundOutcome {
  correct: boolean;
  speed: number;
  multiplier: number;
}

export function scorePick(card: Card, picked: Country, ms: number, streak: number): Answer {
  const correct = picked === card.country;
  if (!correct) return { correct, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.6 + (speed / SPEED.max) * 0.4 };
}
