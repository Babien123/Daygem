import { neighbours, tierOf } from "@/games/kit/words-dict";
import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { FIVES, FOURS, type Pair } from "./data";

/**
 * Ladder: turn one word into another, one letter at a time, every step a real word.
 * Five ladders: three of four letters, then two of five, each a little longer than the last.
 */

export const LADDERS = 5;
export const LADDER_MS = 90_000;
export const HINT_COST = 30;
/** [length, lowest par, highest par] per ladder. */
const PLAN: readonly [4 | 5, number, number][] = [
  [4, 3, 4],
  [4, 4, 5],
  [4, 5, 6],
  [5, 3, 4],
  [5, 4, 6],
];
const SPEED: SpeedCurve = { max: 100, windowMs: LADDER_MS, fastestMs: 6000, power: 1.6 };

export interface Ladder {
  index: number;
  from: string;
  to: string;
  par: number;
}

export function createLadders(seed: string): Ladder[] {
  const rng = createRng(`ladder:${seed}`);
  const used = new Set<string>();
  return PLAN.map(([len, lo, hi], index) => {
    const all: readonly Pair[] = len === 4 ? FOURS : FIVES;
    const fresh = all.filter(([a, b, p]) => p >= lo && p <= hi && !used.has(a) && !used.has(b));
    const [a, b, par] = rng.pick(fresh.length ? fresh : all.filter(([, , p]) => p >= lo && p <= hi));
    used.add(a);
    used.add(b);
    // Half the time the ladder runs the other way, so COLD→WARM and WARM→COLD both turn up.
    const flip = rng.next() < 0.5;
    return { index, from: flip ? b : a, to: flip ? a : b, par };
  });
}

/** Steps from every word to `target` (over every accepted word). */
const distCache = new Map<string, Map<string, number>>();
export function distancesTo(target: string): Map<string, number> {
  const hit = distCache.get(target);
  if (hit) return hit;
  const d = new Map<string, number>([[target, 0]]);
  let q = [target];
  while (q.length) {
    const nq: string[] = [];
    for (const w of q) for (const n of neighbours(w)) if (!d.has(n)) (d.set(n, d.get(w)! + 1), nq.push(n));
    q = nq;
  }
  if (distCache.size > 12) distCache.clear();
  distCache.set(target, d);
  return d;
}

/** The friendliest shortest way on from `word`: the next word is the most common one that gets closer. */
export function bestNext(word: string, target: string): string | null {
  if (word === target) return null;
  const d = distancesTo(target);
  const here = d.get(word);
  if (here === undefined) return null;
  let best: string | null = null;
  let bestTier = 9;
  for (const n of neighbours(word)) {
    if (d.get(n) !== here - 1) continue;
    const t = tierOf(n) ?? 9;
    if (t < bestTier) (best = n), (bestTier = t);
  }
  return best;
}

export function solutionFrom(word: string, target: string): string[] {
  const path = [word];
  for (let w: string | null = word; w && w !== target && path.length < 20; ) {
    w = bestNext(w, target);
    if (w) path.push(w);
  }
  return path;
}

export type StepCheck = { ok: true; word: string } | { ok: false; reason: "same" | "word" };
/** Replace one letter of `word`. */
export function tryStep(word: string, pos: number, ch: string): StepCheck {
  if (word[pos] === ch) return { ok: false, reason: "same" };
  const next = word.slice(0, pos) + ch + word.slice(pos + 1);
  return tierOf(next) === undefined ? { ok: false, reason: "word" } : { ok: true, word: next };
}

/** Positions where typing `ch` makes a word (for typing without picking a spot first). */
export function positionsFor(word: string, ch: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < word.length; i++) if (tryStep(word, i, ch).ok) out.push(i);
  return out;
}

export interface Climb extends RoundOutcome {
  solved: boolean;
  steps: number;
  par: number;
  hints: number;
  parBonus: number;
  speed: number;
  multiplier: number;
  ms: number;
}

/** Steps over par → bonus. */
export const PAR_BONUS = [150, 80, 30];

/**
 * 100 for reaching the word, 150 at par (80 one over, 30 two over), up to 100 for speed,
 * minus 30 per hint. Clean ladders (at par, no hints) build the combo.
 */
export function scoreClimb(l: Ladder, solved: boolean, steps: number, ms: number, hints: number, streak: number): Climb {
  if (!solved) return { solved, steps, par: l.par, hints, parBonus: 0, speed: 0, multiplier: 1, ms, points: 0, quality: 0 };
  const over = Math.max(0, steps - l.par);
  const parBonus = PAR_BONUS[over] ?? 0;
  const speed = speedBonus(ms, SPEED);
  const clean = over === 0 && hints === 0;
  const multiplier = clean ? comboMultiplier(streak) : 1;
  const base = Math.max(0, 100 + parBonus + speed - HINT_COST * hints);
  const quality = Math.max(0.3, Math.min(1, (over === 0 ? 1 : over === 1 ? 0.75 : 0.55) - hints * 0.1));
  return { solved, steps, par: l.par, hints, parBonus, speed, multiplier, ms, points: Math.round(base * multiplier), quality };
}

export const isClean = (c: Climb) => c.solved && c.steps === c.par && c.hints === 0;
