import flips from "@/games/data/flipped.json";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { COUNTRIES, type Country } from "@/games/landmass/logic";
import { labelFor } from "@/games/shaperush/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Flipped: is this country's silhouette real or a mirror image?
 * Only shapes that look clearly different from their mirror are used: flipped.json holds the
 * overlap between each silhouette and its mirror (scripts/build-geo-extra.mjs); near-symmetric
 * ones (Poland, Mongolia, Australia...) are left out.
 */

const OVERLAP = flips as Record<string, number>;
export const MAX_OVERLAP = 0.6;
export const POOL = COUNTRIES.filter((c) => (OVERLAP[c.name] ?? 1) <= MAX_OVERLAP);
export const ROUNDS = 12;
export const ROUND_MS = 5_000;
export const SPEED: SpeedCurve = { max: 100, windowMs: ROUND_MS, fastestMs: 450, power: 1.5 };
/** Cards from here on are also turned. */
export const TURN_FROM = 4;
export const BIG_TURN_FROM = 8;

export { labelFor };

export interface Card {
  index: number;
  country: Country;
  mirrored: boolean;
  /** degrees, applied to both real and mirrored shapes */
  rotate: number;
}

export function createCards(seed: string): Card[] {
  const rng = createRng(`flipped:${seed}`);
  const famous = rng.shuffle(POOL.filter((c) => c.area >= 450_000)).slice(0, TURN_FROM);
  const rest = rng.shuffle(POOL.filter((c) => !famous.includes(c))).slice(0, ROUNDS - TURN_FROM);
  // Six of each, shuffled, never more than three in a row the same way.
  let flips: boolean[] = [];
  for (let t = 0; t < 50; t++) {
    flips = rng.shuffle(Array.from({ length: ROUNDS }, (_, k) => k % 2 === 0));
    if (!/(true,true,true,true|false,false,false,false)/.test(flips.join(","))) break;
  }
  return [...famous, ...rest].map((country, index) => {
    const sign = rng.next() < 0.5 ? -1 : 1;
    const rotate = index < TURN_FROM ? 0 : index < BIG_TURN_FROM ? sign * rng.int(18, 40) : sign * rng.int(45, 120);
    return { index, country, mirrored: flips[index]!, rotate };
  });
}

export interface Answer extends RoundOutcome {
  correct: boolean;
  said: boolean | null;
  speed: number;
  multiplier: number;
}

/** said: true = "mirrored", false = "real", null = out of time */
export function scoreCall(card: Card, said: boolean | null, ms: number, streak: number): Answer {
  const correct = said === card.mirrored;
  if (!correct) return { correct, said, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, said, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}
