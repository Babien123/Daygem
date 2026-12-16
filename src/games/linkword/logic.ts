import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { type Puzzle, PUZZLES } from "./data";

/** Linkword: three words, one missing word that joins each of them into a compound. */

export const ROUNDS = 8;
export const ROUND_MS = 30_000;
export const HINT_COST = 40;
const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 2500, power: 1.4 };

export function createRounds(seed: string): Puzzle[] {
  const rng = createRng(`linkword:${seed}`);
  const out: Puzzle[] = [];
  const answers = new Set<string>();
  for (const p of rng.shuffle(PUZZLES)) {
    if (out.length === ROUNDS) break;
    // One answer per game, and no answer that shows up as a clue in another puzzle of the same game.
    if (answers.has(p.answer) || out.some((q) => q.clues.includes(p.answer) || p.clues.includes(q.answer))) continue;
    answers.add(p.answer);
    out.push(p);
  }
  return out;
}

export function normalise(s: string): string {
  return s.toUpperCase().replace(/[^A-Z]/g, "");
}

export interface Answer extends RoundOutcome {
  solved: boolean;
  hints: number;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(solved: boolean, ms: number, hints: number, streak: number): Answer {
  if (!solved) return { solved, hints, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  const base = Math.max(50, 200 + speed - hints * HINT_COST);
  return { solved, hints, speed, multiplier, points: Math.round(base * multiplier), quality: Math.max(0.3, 0.6 + speed / SPEED.max / 2.5 - hints * 0.15) };
}
