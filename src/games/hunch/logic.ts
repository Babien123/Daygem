import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { ENTRIES, type Entry, type Kind } from "./data";

/**
 * Hunch: eight famous names of one kind, and five clues about one of them, hardest first.
 * Call it early for big points; every wrong call costs a little and opens the next clue.
 */

export const ROUNDS = 6;
export const BOARD = 8;
export const CLUES = 5;
/** Points for a right call after 1, 2, 3, 4 or 5 clues. */
export const LADDER = [250, 180, 120, 70, 30] as const;
export const WRONG_COST = 40;

export interface Round {
  index: number;
  kind: Kind;
  answer: string;
  clues: readonly string[];
  /** Names on the board, the answer among them. */
  board: string[];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`hunch:${seed}`);
  const kinds = rng.shuffle([...new Set(ENTRIES.map((e) => e.kind))]).slice(0, ROUNDS);
  return kinds.map((kind, index) => {
    const pool = rng.shuffle(ENTRIES.filter((e) => e.kind === kind));
    const answer: Entry = pool[0]!;
    const board = rng.shuffle(pool.slice(0, BOARD).map((e) => e.name));
    return { index, kind, answer: answer.name, clues: answer.clues, board };
  });
}

export interface Answer extends RoundOutcome {
  won: boolean;
  /** Clues on the table when the round ended. */
  clues: number;
  wrong: number;
  multiplier: number;
  base: number;
}

/** A finished round. `clues` is how many were showing at the right call (or 5 on a loss). */
export function scoreRound(won: boolean, clues: number, wrong: number, streak: number): Answer {
  const base = won ? Math.max(0, LADDER[Math.min(CLUES, Math.max(1, clues)) - 1]! - WRONG_COST * wrong) : 0;
  const clean = won && wrong === 0;
  const multiplier = clean ? comboMultiplier(streak) : 1;
  const points = Math.round(base * multiplier);
  const quality = won ? Math.max(0.15, (CLUES + 1 - clues) / CLUES - wrong * 0.15) : 0;
  return { won, clues, wrong, base, multiplier, points, quality: Math.min(1, quality) };
}
