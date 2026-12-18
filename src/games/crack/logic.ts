import { tierOf } from "@/games/kit/words-dict";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { TIER1, TIER2 } from "./answers";

/**
 * Crack: find the hidden five-letter word in six tries, then a second and a third.
 * Each guess lights its letters: emerald in the right spot, amber in the word but elsewhere.
 */

export const WORDS = 3;
export const TRIES = 6;
export const WORD_MS = 150_000;
const SPEED: SpeedCurve = { max: 100, windowMs: 120_000, fastestMs: 12_000, power: 1.4 };
/** Bonus for cracking it in 1, 2 ... 6 tries. */
export const TRY_BONUS = [300, 240, 180, 120, 70, 30];

export type Mark = "right" | "near" | "out";

export interface Target {
  index: number;
  answer: string;
}

const t1 = TIER1.split(" ");
const t2 = TIER2.split(" ");

export function createWords(seed: string): Target[] {
  const rng = createRng(`crack:${seed}`);
  // First word from the most common tier, then a coin flip, then the second tier.
  const a = rng.pick(t1);
  const b = rng.pick((rng.next() < 0.5 ? t1 : t2).filter((w) => w !== a));
  const c = rng.pick(t2.filter((w) => w !== b));
  return [a, b, c].map((answer, index) => ({ index, answer }));
}

export const isGuess = (w: string) => w.length === 5 && tierOf(w) !== undefined;

/** Standard marking: exact letters first, then each remaining answer letter can light one amber. */
export function mark(guess: string, answer: string): Mark[] {
  const out: Mark[] = Array(5).fill("out");
  const left = new Map<string, number>();
  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) out[i] = "right";
    else left.set(answer[i]!, (left.get(answer[i]!) ?? 0) + 1);
  }
  for (let i = 0; i < 5; i++) {
    if (out[i] === "right") continue;
    const n = left.get(guess[i]!) ?? 0;
    if (n > 0) {
      out[i] = "near";
      left.set(guess[i]!, n - 1);
    }
  }
  return out;
}

const RANK: Record<Mark, number> = { out: 0, near: 1, right: 2 };
/** Best mark seen for each letter, for the keyboard. */
export function letterStates(guesses: readonly string[], answer: string): Record<string, Mark> {
  const st: Record<string, Mark> = {};
  for (const g of guesses) {
    const m = mark(g, answer);
    for (let i = 0; i < 5; i++) if (!st[g[i]!] || RANK[m[i]!] > RANK[st[g[i]!]!]) st[g[i]!] = m[i]!;
  }
  return st;
}

export interface Crack extends RoundOutcome {
  answer: string;
  solved: boolean;
  tries: number;
  tryBonus: number;
  speed: number;
  multiplier: number;
}

/** 100 for cracking it, a bonus for few tries (300 in one … 30 in six), up to 100 for speed, × combo. */
export function scoreCrack(answer: string, solved: boolean, tries: number, ms: number, streak: number): Crack {
  if (!solved) return { answer, solved, tries, tryBonus: 0, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const tryBonus = TRY_BONUS[tries - 1] ?? 0;
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { answer, solved, tries, tryBonus, speed, multiplier, points: Math.round((100 + tryBonus + speed) * multiplier), quality: Math.min(1, 0.35 + (TRIES - tries) * 0.13) };
}
