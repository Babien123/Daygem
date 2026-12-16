import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { EIGHT, type Entry, FIVE, SEVEN, SIX } from "./words";

/**
 * Jumble: unscramble the word, with a one-word clue. 90 seconds, words get longer.
 */

export const TIME_MS = 90_000;
export const SKIP_PENALTY_MS = 5000;

export interface Round extends Entry {
  index: number;
  letters: string[];
}

/** A shuffle that moves most letters, so the word isn't half-solved on arrival. */
export function scramble(word: string, rng: ReturnType<typeof createRng>): string[] {
  let best = [...word];
  let bestMoved = -1;
  for (let k = 0; k < 30; k++) {
    const s = rng.shuffle([...word]);
    const moved = s.filter((c, i) => c !== word[i]).length;
    if (moved > bestMoved && s.join("") !== word) {
      best = s;
      bestMoved = moved;
    }
    if (moved >= word.length - 1) break;
  }
  return best;
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`jumble:${seed}`);
  const pools = [rng.shuffle(FIVE), rng.shuffle(SIX), rng.shuffle(SEVEN), rng.shuffle(EIGHT)];
  // 3 fives, 3 sixes, 4 sevens, then eights: more than anyone can finish in 90 seconds.
  const plan = [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3];
  const used = [0, 0, 0, 0];
  return plan.map((p, index) => {
    const e = pools[p]![used[p]!++]!;
    return { ...e, index, letters: scramble(e.word, rng) };
  });
}

export const accepts = (r: Entry, guess: string) => guess === r.word || (r.alts ?? []).includes(guess);

export interface Solve extends RoundOutcome {
  word: string;
  ms: number;
}

/** 20 per letter, plus up to 100 for solving within 4 seconds (nothing after 20). */
export function scoreSolve(word: string, ms: number): Solve {
  const speed = Math.round(100 * Math.max(0, Math.min(1, (20_000 - ms) / 16_000)) ** 1.5);
  return { word, ms, points: word.length * 20 + speed, quality: Math.min(1, 0.4 + speed / 160) };
}
