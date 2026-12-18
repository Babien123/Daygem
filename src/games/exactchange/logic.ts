import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Exact Change: a made-up coin system for the day, and eight amounts to pay with as few coins
 * as possible. The systems are picked so that "biggest coin first" fails for many amounts:
 * with coins 1, 4, 9, 15, paying 18 greedily is 15+1+1+1 (4 coins) but 9+9 is only 2.
 */

export const ROUNDS = 8;
export const ROUND_MS = 30_000;
/** Rounds where greedy is a trap. The rest are honest, so you can't just distrust the big coin. */
const TRAPS = 6;
const SPEED: SpeedCurve = { max: 60, windowMs: ROUND_MS, fastestMs: 3000, power: 1.6 };

/** Fewest coins for every amount up to `max` (Infinity when impossible). */
export function fewestTable(coins: readonly number[], max: number): number[] {
  const best = new Array<number>(max + 1).fill(Infinity);
  best[0] = 0;
  for (let a = 1; a <= max; a++) for (const c of coins) if (c <= a && best[a - c]! + 1 < best[a]!) best[a] = best[a - c]! + 1;
  return best;
}

/** One way to pay `amount` with the fewest coins, biggest first. */
export function bestPayment(coins: readonly number[], amount: number): number[] {
  const best = fewestTable(coins, amount);
  const out: number[] = [];
  let a = amount;
  const desc = [...coins].sort((x, y) => y - x);
  while (a > 0) {
    const c = desc.find((c) => c <= a && best[a - c]! === best[a]! - 1)!;
    out.push(c);
    a -= c;
  }
  return out;
}

export function greedyCount(coins: readonly number[], amount: number): number {
  let n = 0;
  let a = amount;
  for (const c of [...coins].sort((x, y) => y - x)) {
    n += Math.floor(a / c);
    a %= c;
  }
  return n;
}

export interface Round {
  index: number;
  amount: number;
  fewest: number;
  /** Greedy needs more coins than the best answer. */
  trap: boolean;
}

export interface Puzzle {
  coins: number[];
  rounds: Round[];
}

const MIN = 11;
const MAX = 64;

export function createPuzzle(seed: string): Puzzle {
  const rng = createRng(`exactchange:${seed}`);
  for (;;) {
    const set = new Set<number>([1]);
    while (set.size < 4) set.add(rng.int(3, 26));
    const coins = [...set].sort((a, b) => a - b);
    const best = fewestTable(coins, MAX);
    const traps: number[] = [];
    const fair: number[] = [];
    for (let a = MIN; a <= MAX; a++) {
      if (coins.includes(a)) continue;
      (greedyCount(coins, a) > best[a]! ? traps : fair).push(a);
    }
    // Want plenty of traps, and answers that aren't all huge piles of coins.
    if (traps.length < TRAPS + 4 || fair.length < ROUNDS) continue;
    const pick = [...rng.shuffle(traps).slice(0, TRAPS), ...rng.shuffle(fair.filter((a) => best[a]! <= 6)).slice(0, ROUNDS - TRAPS)];
    if (pick.length < ROUNDS) continue;
    // Easier amounts first: sort by how many coins the answer needs, then by size.
    const amounts = pick.sort((a, b) => best[a]! - best[b]! || a - b);
    return { coins, rounds: amounts.map((amount, index) => ({ index, amount, fewest: best[amount]!, trap: greedyCount(coins, amount) > best[amount]! })) };
  }
}

export interface Answer extends RoundOutcome {
  used: number | null;
  extra: number;
  perfect: boolean;
  speed: number;
  multiplier: number;
}

/** `used` is the number of coins paid, or null when time ran out. */
export function scoreAnswer(r: Round, used: number | null, ms: number, streak: number): Answer {
  if (used === null) return { used, extra: 0, perfect: false, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const extra = Math.max(0, used - r.fewest);
  const perfect = extra === 0;
  const base = Math.max(0, 100 - extra * 30);
  const speed = perfect ? speedBonus(ms, SPEED) : 0;
  const multiplier = perfect ? comboMultiplier(streak) : 1;
  return { used, extra, perfect, speed, multiplier, points: Math.round((base + speed) * multiplier), quality: perfect ? 1 : Math.max(0, 0.7 - extra * 0.25) };
}
