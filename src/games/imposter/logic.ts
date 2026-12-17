import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { SETS, type Tier } from "./data";

/** Imposter: four things, three share something. Find the odd one, then name what the three share. */

export const ROUNDS = 10;
export const PICK_MS = 12_000;
export const WHY_MS = 10_000;
const PLAN: Tier[] = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3];
const SPEED: SpeedCurve = { max: 60, windowMs: PICK_MS, fastestMs: 900, power: 1.5 };

export interface Round {
  index: number;
  tier: Tier;
  items: string[];
  imposter: string;
  reasons: string[];
  reason: string;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`imposter:${seed}`);
  const used = new Set<number>();
  const usedWords = new Set<string>();
  return PLAN.map((tier, index) => {
    const pool = SETS.map((s, i) => [s, i] as const).filter(([s, i]) => s[4] === tier && !used.has(i) && ![s[0], ...s[1]].some((w) => usedWords.has(w)));
    const fallback = SETS.map((s, i) => [s, i] as const).filter(([s, i]) => s[4] === tier && !used.has(i));
    const [set, i] = rng.pick(pool.length ? pool : fallback);
    used.add(i);
    for (const w of [set[0], ...set[1]]) usedWords.add(w);
    return { index, tier, imposter: set[0], items: rng.shuffle([set[0], ...set[1]]), reason: set[2], reasons: rng.shuffle([set[2], ...set[3]]) };
  });
}

export interface Answer extends RoundOutcome {
  picked: string | null;
  right: boolean;
  why: string | null;
  whyRight: boolean;
  speed: number;
  multiplier: number;
}

export function scorePick(r: Round, picked: string | null, ms: number): Pick<Answer, "picked" | "right" | "speed"> {
  const right = picked === r.imposter;
  return { picked, right, speed: right ? speedBonus(ms, SPEED) : 0 };
}

/** The whole round once the reason is in (or skipped because the imposter was wrong). */
export function scoreRound(r: Round, pick: Pick<Answer, "picked" | "right" | "speed">, why: string | null, streak: number): Answer {
  const whyRight = pick.right && why === r.reason;
  const base = (pick.right ? 100 + pick.speed : 0) + (whyRight ? 100 : 0);
  const multiplier = pick.right && whyRight ? comboMultiplier(streak) : 1;
  return { ...pick, why, whyRight, multiplier, points: Math.round(base * multiplier), quality: (pick.right ? 0.5 : 0) + (whyRight ? 0.5 : 0) };
}
