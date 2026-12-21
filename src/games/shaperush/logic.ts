import { ATLAS } from "@/games/kit/atlas";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { COUNTRIES, type Country } from "@/games/landmass/logic";
import { inShapeTheme, isWorld } from "@/games/kit/shape-themes";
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

export function createDeck(seed: string, theme?: string): Card[] {
  if (!isWorld(theme)) return themedDeck(seed, theme!);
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

/**
 * A continent theme: the biggest third of the theme's countries first, then the rest, then the
 * whole theme again (small themes repeat, never twice in a row). Early decoys are random from the
 * theme; later ones are the closest in size.
 */
function themedDeck(seed: string, theme: string): Card[] {
  const rng = createRng(`shaperush:${theme}:${seed}`);
  const pool = COUNTRIES.filter((c) => inShapeTheme(c.name, theme));
  const bySize = [...pool].sort((a, b) => b.area - a.area);
  const big = bySize.slice(0, Math.ceil(pool.length / 3));
  const order = [...rng.shuffle(big), ...rng.shuffle(bySize.slice(big.length))];
  while (order.length < 60) {
    const lap = rng.shuffle(pool);
    if (lap[0] === order[order.length - 1]) lap.push(lap.shift()!);
    order.push(...lap);
  }
  return order.slice(0, 60).map((country, i) => {
    const rest = pool.filter((c) => c !== country);
    const near = [...rest].sort((a, b) => Math.abs(Math.log(a.area / country.area)) - Math.abs(Math.log(b.area / country.area))).slice(0, 4);
    const decoy = rng.pick(i >= HARD_FROM ? near : rest);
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
