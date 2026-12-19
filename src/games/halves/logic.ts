import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";
import { CONFLICTS } from "./conflicts";
import { TIER1, TIER2, TIER3 } from "./data";

/**
 * Halves: compound words cut in two. Join each left half to its right half (SUN + FLOWER) before the
 * board's clock runs out. Spare halves that fit nothing sit among them, more as the boards go on.
 */

export const BOARD_MS = 50_000;
const SPEED: SpeedCurve = { max: 60, windowMs: 10_000, fastestMs: 900, power: 1.5 };
/** Points per second left when a board is cleared. */
export const CLEAR_PER_SEC = 4;

export type Pair = readonly [string, string];
const parse = (t: string): Pair[] => t.split(",").map((x) => x.trim().split(/\s+/) as unknown as Pair);
export const TIERS: readonly (readonly Pair[])[] = [parse(TIER1), parse(TIER2), parse(TIER3)];
const ALL = TIERS.flat();

/** Left + right halves that must never meet on a board: other real words, and the intended pairs themselves. */
const CLASH = new Set([...CONFLICTS.split(","), ...ALL.map(([l, r]) => `${l} ${r}`)]);
export const clashes = (l: string, r: string) => CLASH.has(`${l} ${r}`);

interface Plan {
  tiers: number[];
  pairs: number;
  spareLeft: number;
  spareRight: number;
}
export const PLAN: readonly Plan[] = [
  { tiers: [0], pairs: 5, spareLeft: 0, spareRight: 1 },
  { tiers: [0, 1], pairs: 6, spareLeft: 1, spareRight: 1 },
  { tiers: [1], pairs: 6, spareLeft: 1, spareRight: 2 },
  { tiers: [1, 2], pairs: 6, spareLeft: 1, spareRight: 2 },
  { tiers: [2], pairs: 6, spareLeft: 2, spareRight: 2 },
];
export const BOARDS = PLAN.length;

export interface Board {
  index: number;
  pairs: Pair[];
  lefts: string[];
  rights: string[];
}

function build(rng: Rng, plan: Plan, used: Set<string>, index: number): Board {
  const pool = rng.shuffle(plan.tiers.flatMap((t) => TIERS[t]!)).filter(([l, r]) => !used.has(l + r));
  const pairs: Pair[] = [];
  const words = new Set<string>();
  const fits = (l: string, r: string) =>
    !words.has(l) && !words.has(r) && l !== r && pairs.every(([pl, pr]) => !clashes(l, pr) && !clashes(pl, r));
  for (const [l, r] of pool) {
    if (pairs.length >= plan.pairs) break;
    if (!fits(l, r)) continue;
    pairs.push([l, r]);
    words.add(l).add(r);
  }
  const lefts = pairs.map((p) => p[0]);
  const rights = pairs.map((p) => p[1]);
  // Spare halves: real halves from other compounds that join with nothing on this board.
  const spares = rng.shuffle(ALL);
  for (const [l] of spares) {
    if (lefts.length >= pairs.length + plan.spareLeft) break;
    if (words.has(l) || rights.some((r) => clashes(l, r))) continue;
    lefts.push(l);
    words.add(l);
  }
  for (const [, r] of spares) {
    if (rights.length >= pairs.length + plan.spareRight) break;
    if (words.has(r) || lefts.some((l) => clashes(l, r))) continue;
    rights.push(r);
    words.add(r);
  }
  for (const [l, r] of pairs) used.add(l + r);
  return { index, pairs, lefts: rng.shuffle(lefts), rights: rng.shuffle(rights) };
}

export function createBoards(seed: string): Board[] {
  const rng = createRng(`halves:${seed}`);
  const used = new Set<string>();
  return PLAN.map((p, i) => build(rng, p, used, i));
}

export const pairOf = (b: Board, l: string, r: string) => b.pairs.some(([pl, pr]) => pl === l && pr === r);

export interface Join extends RoundOutcome {
  word: string;
  clean: boolean;
  speed: number;
  multiplier: number;
  clear: number;
}

/** 100 per join plus up to 60 for a quick one, × combo for clean joins in a row. */
export function scoreJoin(l: string, r: string, msSinceLast: number, clean: boolean, streak: number): Join {
  const speed = speedBonus(msSinceLast, SPEED);
  const multiplier = clean ? comboMultiplier(streak) : 1;
  return { word: l + r, clean, speed, multiplier, clear: 0, points: Math.round((100 + speed) * multiplier), quality: clean ? 1 : 0.6 };
}

export const missed = (word: string): Join => ({ word, clean: false, speed: 0, multiplier: 1, clear: 0, points: 0, quality: 0 });
