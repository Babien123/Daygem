import data from "@/games/data/population.json";
import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * More or Less: does the next country have more or fewer people than this one?
 * One chain per day, the same for everyone. It starts with big gaps and gets closer.
 * The run ends at the first wrong answer (or when time runs out on a question).
 */

export interface Country {
  name: string;
  code: string;
  pop: number;
}

export const COUNTRIES: Country[] = data.countries;
export const DATA_YEAR = data.year;
export const CHAIN = 40;
export const ROUND_MS = 10_000;

/** Smallest allowed ratio between neighbours at step i: 3x at the start, 1.12x from step ~16. */
export const minRatio = (i: number) => Math.max(1.12, 3 - i * 0.12);
/** Later on, avoid giveaway gaps. */
export const maxRatio = (i: number) => (i < 6 ? 40 : i < 14 ? 6 : 2.5);

export function createChain(seed: string): Country[] {
  const rng = createRng(`moreorless:${seed}`);
  // Start from a well-known mid-sized country.
  const first = rng.pick(COUNTRIES.filter((c) => c.pop > 8e6 && c.pop < 90e6));
  const chain = [first];
  const used = new Set([first.code]);
  for (let i = 0; i < CHAIN; i++) {
    const a = chain[chain.length - 1]!;
    let lo = minRatio(i);
    let hi = maxRatio(i);
    let pool: Country[] = [];
    for (let relax = 0; relax < 6 && pool.length === 0; relax++) {
      pool = COUNTRIES.filter((c) => {
        if (used.has(c.code)) return false;
        const r = Math.max(c.pop, a.pop) / Math.min(c.pop, a.pop);
        return r >= lo && r <= hi;
      });
      lo = Math.max(1.05, lo * 0.85);
      hi *= 1.6;
    }
    const b = rng.pick(pool);
    used.add(b.code);
    chain.push(b);
  }
  return chain;
}

export type Answer = "more" | "fewer";

export const truth = (a: Country, b: Country): Answer => (b.pop > a.pop ? "more" : "fewer");

export interface Step extends RoundOutcome {
  correct: boolean;
}

/** 100 per correct answer, times a combo that grows to x1.5 after five in a row. */
export function scoreStep(a: Country, b: Country, answer: Answer | null, streak: number): Step {
  const correct = answer !== null && answer === truth(a, b);
  if (!correct) return { correct, points: 0, quality: 0 };
  return { correct, points: Math.round(100 * comboMultiplier(streak)), quality: 1 };
}

export function formatPop(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} billion`;
  if (n >= 1e7) return `${Math.round(n / 1e6)} million`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} million`;
  return `${Math.round(n / 1e3)} thousand`;
}

export function ratioText(a: Country, b: Country): string {
  const r = b.pop / a.pop;
  return r >= 1 ? `${r.toFixed(r < 10 ? 1 : 0)}× as many` : `${(1 / r).toFixed(1 / r < 10 ? 1 : 0)}× fewer`;
}
