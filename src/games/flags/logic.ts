import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import type { FlagCountry } from "./data";
import { lookalikesOf, themePool } from "./themes";

/** Flags: a flag, four country names. Ten rounds, easy to hard, with lookalike flags as decoys. */

export const ROUNDS = 10;
export const ROUND_MS = 8000;
const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 600, power: 1.6 };
/** Wanted tier for each round: three easy, four medium, three hard (nearest tier when a theme runs out). */
const PLAN: (1 | 2 | 3)[] = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3];

/**
 * Picks `n` countries from the pool, following a tier plan. When a tier is used up it takes the
 * nearest one (so small themes still go easy to hard). Shared with Flag Rush.
 */
export function pickByPlan(rng: Rng, pool: readonly FlagCountry[], plan: readonly (1 | 2 | 3)[]): FlagCountry[] {
  const left = rng.shuffle(pool);
  const out: FlagCountry[] = [];
  for (const want of plan) {
    if (!left.length) break;
    let best = 0;
    for (let i = 1; i < left.length; i++) if (Math.abs(left[i]!.t - want) < Math.abs(left[best]!.t - want)) best = i;
    out.push(left.splice(best, 1)[0]!);
  }
  return out;
}

/**
 * Decoys for `answer` from the theme's pool: lookalike flags first (more of them later in the run),
 * then countries from the same region, then anything in the pool.
 */
export function decoysFor(rng: Rng, answer: FlagCountry, pool: readonly FlagCountry[], n: number, maxLookalikes: number): FlagCountry[] {
  const out: FlagCountry[] = [];
  const add = (c: FlagCountry) => {
    if (out.length < n && c.c !== answer.c && !out.includes(c)) out.push(c);
  };
  const look = new Set(lookalikesOf(answer));
  rng
    .shuffle(pool.filter((c) => look.has(c.c)))
    .slice(0, maxLookalikes)
    .forEach(add);
  rng.shuffle(pool.filter((c) => c.region === answer.region)).forEach(add);
  rng.shuffle(pool).forEach(add);
  return out;
}

export interface Round {
  index: number;
  country: FlagCountry;
  options: FlagCountry[];
  /** The decoy codes that are lookalikes of the answer (for the "looks alike" note). */
  lookalike: string[];
}

export function createRounds(seed: string, theme?: string): Round[] {
  const rng = createRng(`flags:${theme ?? "world"}:${seed}`);
  const pool = themePool(theme);
  return pickByPlan(rng, pool, PLAN).map((country, index) => {
    const decoys = decoysFor(rng, country, pool, 3, index < 3 ? 1 : index < 7 ? 2 : 3);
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
