import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { type Word, WORDS } from "./data";

/** Spellbound: four spellings, one is right. Twelve words, easy to hard. */

export const ROUNDS = 12;
export const ROUND_MS = 7000;
const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 600, power: 1.6 };
const PLAN: (1 | 2 | 3)[] = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];

export interface Round {
  index: number;
  word: Word;
  options: string[];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`spellbound:${seed}`);
  const used = new Set<string>();
  return PLAN.map((tier, index) => {
    const word = rng.pick(WORDS.filter((x) => x.tier === tier && !used.has(x.right)));
    used.add(word.right);
    return { index, word, options: rng.shuffle([word.right, ...word.wrong]) };
  });
}

export interface Answer extends RoundOutcome {
  picked: string | null;
  right: boolean;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: string | null, ms: number, streak: number): Answer {
  const right = picked === r.word.right;
  if (!right) return { picked, right, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { picked, right, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}

/** Index ranges where a wrong spelling differs from the right one, for highlighting the fix. */
export function diffSpan(right: string, wrong: string): [number, number] {
  let a = 0;
  while (a < right.length && right[a] === wrong[a]) a++;
  let b = 0;
  while (b < right.length - a && right[right.length - 1 - b] === wrong[wrong.length - 1 - b]) b++;
  return [a, right.length - b];
}
