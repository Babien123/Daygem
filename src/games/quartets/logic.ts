import { createRng, hashString } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { type Group, PUZZLES, type Puzzle } from "./puzzles";

/**
 * Quartets: sixteen words, four hidden groups of four. Find them all with fewer than four mistakes.
 */

export const MISTAKES = 4;

export function puzzleFor(seed: string): { puzzle: Puzzle; words: string[] } {
  const puzzle = PUZZLES[hashString(`quartets:${seed}`) % PUZZLES.length]!;
  const rng = createRng(`quartets-order:${seed}`);
  return { puzzle, words: rng.shuffle(puzzle.flatMap((g) => g.words)) };
}

export type Guess = { kind: "correct"; group: Group; level: number } | { kind: "one-away" } | { kind: "wrong" } | { kind: "repeat" };

export function check(puzzle: Puzzle, picked: readonly string[], previous: readonly string[]): Guess {
  const key = [...picked].sort().join("|");
  if (previous.includes(key)) return { kind: "repeat" };
  for (const [level, group] of puzzle.entries()) {
    const hits = picked.filter((w) => group.words.includes(w)).length;
    if (hits === 4) return { kind: "correct", group, level };
    if (hits === 3) return { kind: "one-away" };
  }
  return { kind: "wrong" };
}

export interface GroupResult extends RoundOutcome {
  found: boolean;
}

/** 100 per group found, plus a finishing bonus of 200 minus 50 per mistake. */
export function finalScore(found: number, mistakes: number): { groups: GroupResult[]; bonus: number } {
  const groups = Array.from({ length: 4 }, (_, i) => ({ found: i < found, points: i < found ? 100 : 0, quality: i < found ? 1 : 0 }));
  const bonus = found === 4 ? Math.max(0, 200 - 50 * mistakes) : 0;
  return { groups, bonus };
}
