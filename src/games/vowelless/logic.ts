import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { THEMES } from "./data";

/**
 * Vowelless: a word or phrase with its vowels taken out and its spaces moved ("CHC LT CK").
 * Work it out in your head, hit "Got it", then pick it from four look-alikes before the fuse burns down.
 */

export const ROUNDS = 12;
/** Time to crack it before the choices show up anyway. */
export const SOLVE_MS = 14_000;
/** Time to pick once the choices are up. */
export const PICK_MS = 4000;
/** Pick time when the choices came up because the solve time ran out. */
export const LATE_PICK_MS = 6000;
const SPEED: SpeedCurve = { max: 150, windowMs: SOLVE_MS, fastestMs: 900, power: 1.4 };
/** Rounds 1-4 single words, 5-8 two words or long single words, 9-12 the longest. */
const PLAN = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3] as const;

export const consonants = (w: string) => w.replace(/[AEIOU ]/g, "");
export const tierOf = (w: string) => {
  const c = consonants(w).length;
  const words = w.split(" ").length;
  if (words >= 3 || c >= 10) return 3;
  if (words === 2 || c >= 7) return 2;
  return 1;
};

/** Regroup the consonants into chunks of 2-4 that don't line up with the real word breaks. */
export function skeleton(answer: string, rng: Rng): string[] {
  const c = consonants(answer);
  const real = answer.split(" ").map(consonants).filter(Boolean).join(" ");
  let best: string[] = [c];
  for (let k = 0; k < 12; k++) {
    const groups: string[] = [];
    let i = 0;
    while (i < c.length) {
      const left = c.length - i;
      let n = left <= 4 ? left : rng.int(2, 4);
      if (left - n === 1) n += n < 4 ? 1 : -1;
      groups.push(c.slice(i, i + n));
      i += n;
    }
    best = groups;
    if (groups.join(" ") !== real && (c.length < 6 || groups.length > 1)) break;
  }
  return best;
}

function similarity(a: string, b: string): number {
  // Longest common subsequence of the consonants, plus a nudge for the same start and length.
  const x = consonants(a);
  const y = consonants(b);
  const dp = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) dp[i]![j] = x[i - 1] === y[j - 1] ? dp[i - 1]![j - 1]! + 1 : Math.max(dp[i - 1]![j]!, dp[i]![j - 1]!);
  return dp[x.length]![y.length]! / Math.max(x.length, y.length) + (x[0] === y[0] ? 0.25 : 0) - Math.abs(x.length - y.length) * 0.04;
}

export interface Round {
  index: number;
  theme: string;
  answer: string;
  groups: string[];
  options: string[];
}

export function createRounds(seed: string): Round[] {
  const rng = createRng(`vowelless:${seed}`);
  const used = new Set<string>();
  const themes = rng.shuffle(THEMES);
  return PLAN.map((tier, index) => {
    // Rotate through the themes so the same one never comes twice in a row.
    const ordered = [...themes.slice(index % themes.length), ...themes.slice(0, index % themes.length)];
    let theme = ordered[0]!;
    let pool: string[] = [];
    for (const t of ordered) {
      pool = t.items.filter((w) => tierOf(w) === tier && !used.has(w));
      if (pool.length) {
        theme = t;
        break;
      }
    }
    if (!pool.length) pool = theme.items.filter((w) => !used.has(w));
    const answer = rng.pick(pool);
    used.add(answer);
    const others = theme.items.filter((w) => w !== answer).map((w) => [w, similarity(answer, w) + rng.next() * 0.15] as const);
    others.sort((a, b) => b[1] - a[1]);
    const options = rng.shuffle([answer, ...others.slice(0, 3).map(([w]) => w)]);
    return { index, theme: theme.name, answer, groups: skeleton(answer, rng), options };
  });
}

export interface Answer extends RoundOutcome {
  picked: string | null;
  right: boolean;
  /** ms to "Got it", or null when the choices came up on their own. */
  solveMs: number | null;
  speed: number;
  multiplier: number;
}

/** 100 for the right answer (60 if you needed the choices), up to 150 for a fast "Got it", × combo. */
export function scoreAnswer(r: Round, picked: string | null, solveMs: number | null, streak: number): Answer {
  const right = picked === r.answer;
  if (!right) return { picked, right, solveMs, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = solveMs === null ? 0 : speedBonus(solveMs, SPEED);
  const multiplier = comboMultiplier(streak);
  const base = solveMs === null ? 60 : 100;
  return { picked, right, solveMs, speed, multiplier, points: Math.round((base + speed) * multiplier), quality: solveMs === null ? 0.4 : Math.min(1, 0.55 + speed / 300) };
}
