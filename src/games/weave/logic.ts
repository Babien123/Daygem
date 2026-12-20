import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { wordsOf } from "@/games/kit/words-dict";
import { isNice, isPlayable } from "@/games/kit/words-extra";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Weave: two words woven into one strand, each keeping its own letter order. Lift the letters of one word
 * onto the upper thread; what stays below must be the other word. Any split into two real words counts.
 */

export const ROUNDS = 8;
export const ROUND_MS = 40_000;
export const BASE = 100;
export const SPEED: SpeedCurve = { max: 100, windowMs: 30_000, fastestMs: 2500, power: 1.6 };
/** Word lengths per round: warm up with 4 + 4, finish on 5 + 5. */
export const PLAN: readonly [number, number][] = [
  [4, 4],
  [4, 4],
  [4, 5],
  [4, 5],
  [5, 5],
  [4, 5],
  [5, 5],
  [5, 5],
];

export interface Round {
  a: string;
  b: string;
  /** The woven strand. */
  letters: string;
  /** true where the letter belongs to `a` (the intended split; any valid split is accepted). */
  mask: boolean[];
}

let pools: Record<4 | 5, string[]> | null = null;
function pool(len: 4 | 5): string[] {
  if (!pools) {
    // Common words only, and no easy plurals or past tenses: the fun is in untangling real shapes.
    const ok = (w: string) => isNice(w) && !/(S|ED)$/.test(w) && !/(.)\1\1/.test(w);
    pools = { 4: wordsOf(4, 0).filter(ok), 5: wordsOf(5, 0).filter(ok) };
  }
  return pools[len];
}

/** A random interleave of a and b, never more than three of one word in a row and never one word first-then-other. */
export function weaveOf(rng: Rng, a: string, b: string): boolean[] {
  for (let tries = 0; tries < 50; tries++) {
    const mask: boolean[] = [];
    let ia = 0;
    let ib = 0;
    let run = 0;
    let last: boolean | null = null;
    while (ia < a.length || ib < b.length) {
      let takeA: boolean;
      if (ia >= a.length) takeA = false;
      else if (ib >= b.length) takeA = true;
      else if (run >= 2 && last !== null) takeA = !last;
      else takeA = rng.next() < (a.length - ia) / (a.length - ia + b.length - ib);
      mask.push(takeA);
      if (takeA) ia++;
      else ib++;
      run = takeA === last ? run + 1 : 1;
      last = takeA;
    }
    let maxRun = 1;
    let r = 1;
    for (let i = 1; i < mask.length; i++) {
      r = mask[i] === mask[i - 1] ? r + 1 : 1;
      maxRun = Math.max(maxRun, r);
    }
    let switches = 0;
    for (let i = 1; i < mask.length; i++) if (mask[i] !== mask[i - 1]) switches++;
    if (maxRun <= 3 && switches >= Math.min(a.length, b.length)) return mask;
  }
  // Fallback (never seen in practice): strict alternation, the longer word's spare letter at the end.
  const out: boolean[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) out.push(true);
    if (i < b.length) out.push(false);
  }
  return out;
}

export function interleave(a: string, b: string, mask: readonly boolean[]): string {
  let ia = 0;
  let ib = 0;
  return mask.map((m) => (m ? a[ia++] : b[ib++])).join("");
}

export function createWeave(seed: string): Round[] {
  const rng = createRng(`weave:${seed}`);
  const used = new Set<string>();
  return PLAN.map(([la, lb]) => {
    for (;;) {
      const a = rng.pick(pool(la as 4 | 5));
      const b = rng.pick(pool(lb as 4 | 5));
      if (a === b || used.has(a) || used.has(b) || a[0] === b[0]) continue;
      // Too many shared letters makes the strand a guessing game rather than a puzzle.
      const shared = [...new Set(a)].filter((c) => b.includes(c)).length;
      if (shared > 2) continue;
      const mask = weaveOf(rng, a, b);
      const letters = interleave(a, b, mask);
      if (letters.length !== a.length + b.length) continue;
      used.add(a);
      used.add(b);
      return { a, b, letters, mask };
    }
  });
}

/** Upper and lower words for a set of lifted indices. */
export function split(letters: string, lifted: ReadonlySet<number>): [string, string] {
  let up = "";
  let down = "";
  [...letters].forEach((c, i) => (lifted.has(i) ? (up += c) : (down += c)));
  return [up, down];
}

export const solves = (letters: string, lifted: ReadonlySet<number>) => {
  const [up, down] = split(letters, lifted);
  return up.length >= 3 && down.length >= 3 && isPlayable(up) && isPlayable(down);
};

export interface Answer extends RoundOutcome {
  solved: boolean;
  speed: number;
  multiplier: number;
  words: [string, string] | null;
}

export function scoreRound(solved: boolean, ms: number, streak: number, words: [string, string] | null): Answer {
  if (!solved) return { solved, speed: 0, multiplier: 1, points: 0, quality: 0, words };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { solved, speed, multiplier, words, points: Math.round((BASE + speed) * multiplier), quality: 0.5 + (0.5 * speed) / SPEED.max };
}
