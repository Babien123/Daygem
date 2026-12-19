import { createRng } from "@/platform/rng";
import type { DifficultyId } from "@/platform/types";
import { type PuzzleScore, scorePuzzle } from "@/games/kit/logic-score";

/**
 * Codebreak: find a hidden code of coloured pegs. After each guess you learn how many pegs are
 * the right colour in the right place (exact) and how many more are the right colour in the
 * wrong place (near). `candidates` counts the codes still consistent with every answer so far,
 * which the game shows so players can see their logic narrowing it down.
 */

export interface Config {
  slots: number;
  colors: number;
  repeats: boolean;
  maxGuesses: number;
  codes: number;
}

export const CONFIG_BY: Record<DifficultyId, Config> = {
  easy: { slots: 4, colors: 5, repeats: false, maxGuesses: 8, codes: 3 },
  normal: { slots: 4, colors: 6, repeats: false, maxGuesses: 8, codes: 3 },
  hard: { slots: 4, colors: 6, repeats: true, maxGuesses: 9, codes: 3 },
};

export interface Puzzle {
  config: Config;
  secrets: number[][];
}

export function createPuzzle(seed: string, difficulty: DifficultyId = "normal"): Puzzle {
  const config = CONFIG_BY[difficulty];
  const rng = createRng(`codebreak:${difficulty}:${seed}`);
  const all = Array.from({ length: config.colors }, (_, i) => i);
  const secrets = Array.from({ length: config.codes }, () =>
    config.repeats ? Array.from({ length: config.slots }, () => rng.int(0, config.colors - 1)) : rng.shuffle(all).slice(0, config.slots),
  );
  return { config, secrets };
}

export interface Feedback {
  exact: number;
  near: number;
}

export function feedback(secret: readonly number[], guess: readonly number[]): Feedback {
  let exact = 0;
  const s = new Map<number, number>();
  const g = new Map<number, number>();
  secret.forEach((c, i) => {
    if (guess[i] === c) exact++;
    else {
      s.set(c, (s.get(c) ?? 0) + 1);
      g.set(guess[i]!, (g.get(guess[i]!) ?? 0) + 1);
    }
  });
  let near = 0;
  for (const [c, n] of g) near += Math.min(n, s.get(c) ?? 0);
  return { exact, near };
}

/** Every code allowed by the config. */
export function allCodes(c: Config): number[][] {
  const out: number[][] = [];
  const cur: number[] = [];
  const go = () => {
    if (cur.length === c.slots) {
      out.push([...cur]);
      return;
    }
    for (let k = 0; k < c.colors; k++) {
      if (!c.repeats && cur.includes(k)) continue;
      cur.push(k);
      go();
      cur.pop();
    }
  };
  go();
  return out;
}

/** Codes consistent with all the guesses so far (each guess paired with the feedback it got). */
export function candidates(c: Config, history: readonly { guess: number[]; fb: Feedback }[], pool = allCodes(c)): number[][] {
  return pool.filter((code) => history.every((h) => {
    const f = feedback(code, h.guess);
    return f.exact === h.fb.exact && f.near === h.fb.near;
  }));
}

export const GUESS_BONUS = 50;

/** 200 cracked + 50 per guess left over + up to 300 for speed (par two minutes). */
export function scoreCode(c: Config, cracked: boolean, guesses: number, ms: number): PuzzleScore & { guesses: number } {
  const left = Math.max(0, c.maxGuesses - guesses);
  const bonusMax = GUESS_BONUS * (c.maxGuesses - 1);
  return { ...scorePuzzle({ solved: cracked, ms, parMs: 120_000, bonus: cracked ? left * GUESS_BONUS : 0, bonusMax: bonusMax * 0.5 }), guesses };
}
