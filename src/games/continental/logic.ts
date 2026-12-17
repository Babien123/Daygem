import { ATLAS, type AtlasCountry, type Continent } from "@/games/kit/atlas";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Continental: a 45-second sprint. Countries come one at a time; send each to its continent.
 * Every right answer paints that country on the world map, so the run leaves a picture behind.
 * Transcontinental, disputed and overseas places (Russia, Turkey, Kazakhstan, the Caucasus, Cyprus,
 * Greenland...) are never asked: see scripts/build-atlas-data.mjs.
 */

export const GAME_MS = 45_000;
/** A wrong answer locks the buttons this long. */
export const PENALTY_MS = 1_200;
export const BASE = 100;
export const SPEED: SpeedCurve = { max: 60, windowMs: 2_500, fastestMs: 450, power: 1.5 };

export const POOL: AtlasCountry[] = ATLAS.filter((c): c is AtlasCountry & { cont: Continent } => c.cont !== "");

/**
 * The day's deck: big, well-known countries first, then everything mixed.
 * Long enough that nobody runs out in 45 seconds.
 */
export function createDeck(seed: string): AtlasCountry[] {
  const rng = createRng(`continental:${seed}`);
  const big = rng.shuffle(POOL.filter((c) => c.area >= 500_000)).slice(0, 8);
  const rest = rng.shuffle(POOL.filter((c) => !big.includes(c)));
  // Avoid two in a row from the same continent too often, so it doesn't feel like a pattern.
  const deck = [...big];
  const left = [...rest];
  while (left.length) {
    const prev = deck[deck.length - 1]?.cont;
    const k = left.findIndex((c) => c.cont !== prev);
    deck.push(left.splice(k >= 0 && rng.next() < 0.7 ? k : 0, 1)[0]!);
  }
  return deck;
}

export interface Answer extends RoundOutcome {
  country: string;
  picked: Continent;
  correct: boolean;
  speed: number;
  multiplier: number;
}

export function scorePick(c: AtlasCountry, picked: Continent, ms: number, streak: number): Answer {
  const correct = c.cont === picked;
  if (!correct) return { country: c.name, picked, correct, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { country: c.name, picked, correct, speed, multiplier, points: Math.round((BASE + speed) * multiplier), quality: 0.6 + (speed / SPEED.max) * 0.4 };
}
