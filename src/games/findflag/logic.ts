import { decoysFor, pickByPlan } from "@/games/flags/logic";
import type { FlagCountry } from "@/games/flags/data";
import { lookalikesOf, themePool } from "@/games/flags/themes";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Find the Flag: Flags turned around. A country name, four flags; tap the right one.
 * Ten rounds, easy to hard; later rounds put lookalike flags next to the right one.
 */

export const ROUNDS = 10;
export const ROUND_MS = 9000;
const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 700, power: 1.6 };
const PLAN: (1 | 2 | 3)[] = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3];

export interface Round {
  index: number;
  country: FlagCountry;
  options: FlagCountry[];
  /** Decoys whose flags look like the answer's. */
  lookalike: string[];
}

export function createRounds(seed: string, theme?: string): Round[] {
  const rng = createRng(`findflag:${theme ?? "world"}:${seed}`);
  const pool = themePool(theme);
  return pickByPlan(rng, pool, PLAN).map((country, index) => {
    // Lookalikes are the whole point here, so they come in a round earlier than in Flags.
    const decoys = decoysFor(rng, country, pool, 3, index < 2 ? 1 : index < 6 ? 2 : 3);
    const look = new Set(lookalikesOf(country));
    return { index, country, options: rng.shuffle([country, ...decoys]), lookalike: decoys.filter((d) => look.has(d.c)).map((d) => d.c) };
  });
}

export interface Answer extends RoundOutcome {
  picked: string | null;
  right: boolean;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: string | null, ms: number, streak: number): Answer {
  const right = picked === r.country.c;
  if (!right) return { picked, right, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { picked, right, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}
