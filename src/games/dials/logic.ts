import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { wordsOf } from "@/games/kit/words-dict";
import { isNice, isPlayable } from "@/games/kit/words-extra";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Dials: a combination lock made of letter dials. Each dial is a ring of letters; three rows show through the
 * window. Turn the dials until all three rows read as real words at once.
 */

export const ROUNDS = 6;
export const ROWS = 3;
export const ROUND_MS = 60_000;
export const BASE = 100;
export const SPEED: SpeedCurve = { max: 100, windowMs: 50_000, fastestMs: 5000, power: 1.4 };

/** Per round: how many dials, and how many letters on each ring (three belong to the words, the rest are decoys). */
export const PLAN: readonly { dials: 4 | 5; ring: number }[] = [
  { dials: 4, ring: 4 },
  { dials: 4, ring: 5 },
  { dials: 4, ring: 5 },
  { dials: 5, ring: 4 },
  { dials: 5, ring: 5 },
  { dials: 5, ring: 5 },
];

export interface Round {
  /** The intended rows, top to bottom (any three real words count). */
  words: string[];
  /** Each dial's ring of letters, read downwards; the intended rows sit at ring positions 0, 1, 2. */
  rings: string[];
  /** Starting turn of each dial: the top row shows ring[start]. */
  start: number[];
}

const DECOY = "EEEAAAIIOOURRTTNNSSLLDDCMPBGHFKWY";

let pools: Record<4 | 5, string[]> | null = null;
function pool(len: 4 | 5): string[] {
  // Common words, no plain plurals: three rows of everyday words.
  if (!pools) pools = { 4: wordsOf(4, 0).filter((w) => isNice(w) && !w.endsWith("S")), 5: wordsOf(5, 0).filter((w) => isNice(w) && !w.endsWith("S")) };
  return pools[len];
}

export const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The rows shown for a set of turns. */
export function rowsAt(rings: readonly string[], turns: readonly number[]): string[] {
  return Array.from({ length: ROWS }, (_, r) => rings.map((ring, c) => ring[mod(turns[c]! + r, ring.length)]).join(""));
}

export const rowOk = (w: string) => isPlayable(w, 4);
export const solved = (rings: readonly string[], turns: readonly number[]) => rowsAt(rings, turns).every(rowOk);

function buildRound(rng: Rng, dials: 4 | 5, ringLen: number, used: Set<string>): Round {
  for (;;) {
    const words = rng.shuffle(pool(dials)).slice(0, ROWS);
    if (words.some((w) => used.has(w)) || new Set(words).size < ROWS) continue;
    // Every column should hold at least two different letters, or the dial is pointless.
    const cols = Array.from({ length: dials }, (_, c) => words.map((w) => w[c]!));
    if (cols.filter((col) => new Set(col).size === 1).length > 0) continue;
    const rings = cols.map((col) => {
      const decoys: string[] = [];
      while (decoys.length < ringLen - ROWS) {
        const ch = rng.pick([...DECOY]);
        if (!col.includes(ch) && !decoys.includes(ch)) decoys.push(ch);
      }
      return [...col, ...decoys].join("");
    });
    // Scramble: most dials off by at least one, and the start must not already be solved.
    let start: number[] = [];
    for (let t = 0; t < 30; t++) {
      start = rings.map((ring) => rng.int(0, ring.length - 1));
      const home = start.filter((x) => x === 0).length;
      if (home <= 1 && !solved(rings, start) && !rowsAt(rings, start).some(rowOk)) break;
    }
    if (solved(rings, start)) continue;
    words.forEach((w) => used.add(w));
    return { words, rings, start };
  }
}

export function createDials(seed: string): Round[] {
  const rng = createRng(`dials:${seed}`);
  const used = new Set<string>();
  return PLAN.map(({ dials, ring }) => buildRound(rng, dials, ring, used));
}

/** Shortest number of clicks to bring every dial home from `turns` (either direction). */
export function clicksToHome(rings: readonly string[], turns: readonly number[]): number {
  return rings.reduce((t, ring, c) => {
    const d = mod(turns[c]!, ring.length);
    return t + Math.min(d, ring.length - d);
  }, 0);
}

export interface Answer extends RoundOutcome {
  solved: boolean;
  speed: number;
  multiplier: number;
  /** The rows the player ended on (or the intended ones after a miss). */
  rows: string[];
}

export function scoreRound(ok: boolean, ms: number, streak: number, rows: string[]): Answer {
  if (!ok) return { solved: false, speed: 0, multiplier: 1, points: 0, quality: 0, rows };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { solved: true, speed, multiplier, rows, points: Math.round((BASE + speed) * multiplier), quality: 0.5 + (0.5 * speed) / SPEED.max };
}
