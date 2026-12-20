import { decoysFor, pickByPlan } from "@/games/flags/logic";
import type { FlagCountry } from "@/games/flags/data";
import { lookalikesOf, themePool } from "@/games/flags/themes";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Flag Rush: flags one after another for 45 seconds, two names each. The first cards are famous
 * flags with a far-off decoy; then the decoy is a lookalike or a neighbour.
 */

export const GAME_MS = 45_000;
export const PENALTY_MS = 1_000;
export const SPEED: SpeedCurve = { max: 60, windowMs: 3_000, fastestMs: 450, power: 1.5 };
/** From this card on, the decoy is a lookalike when the flag has one. */
export const HARD_FROM = 6;
/** Cards in a deck. Small themes repeat their flags (never twice in a row). */
const DECK = 60;

export interface Card {
  country: FlagCountry;
  /** [left, right] */
  options: [FlagCountry, FlagCountry];
}

export function createDeck(seed: string, theme?: string): Card[] {
  const rng = createRng(`flagrush:${theme ?? "world"}:${seed}`);
  const pool = themePool(theme);
  const order: FlagCountry[] = [];
  // First lap easy to hard; later laps reshuffled. Never the same flag twice in a row.
  const lap = (first: boolean) => pickByPlan(rng, pool, pool.map((_, i) => (first ? (Math.min(3, 1 + Math.floor((i / pool.length) * 3)) as 1 | 2 | 3) : 2)));
  for (let first = true; order.length < DECK; first = false) {
    const next = first ? lap(true) : rng.shuffle(pool);
    if (order.length && next[0]!.c === order[order.length - 1]!.c) next.push(next.shift()!);
    order.push(...next);
  }
  return order.slice(0, DECK).map((country, i) => {
    const hard = i >= HARD_FROM;
    const look = lookalikesOf(country);
    const plain = pool.filter((c) => c.c !== country.c && !look.includes(c.c));
    const far = plain.filter((c) => c.region !== country.region);
    const decoy = hard || !plain.length ? decoysFor(rng, country, pool, 1, 1)[0]! : rng.pick(far.length ? far : plain);
    return { country, options: rng.next() < 0.5 ? [country, decoy] : [decoy, country] };
  });
}

export interface Answer extends RoundOutcome {
  correct: boolean;
  speed: number;
  multiplier: number;
}

export function scorePick(card: Card, picked: FlagCountry, ms: number, streak: number): Answer {
  const correct = picked.c === card.country.c;
  if (!correct) return { correct, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { correct, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.6 + (speed / SPEED.max) * 0.4 };
}
