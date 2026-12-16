import { COUNTRIES as AREAS } from "@/games/landmass/logic";
import { COUNTRIES as PEOPLE, DATA_YEAR } from "@/games/moreorless/logic";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Rank It: put five countries in order, biggest first, by population or by area.
 * Score is how many of the ten pairs you got the right way round, plus a bonus for a perfect order.
 */

export const ROUNDS = 5;
export const ITEMS = 5;
export const ROUND_MS = 30_000;

export type Metric = "population" | "area";
export interface Item {
  name: string;
  value: number;
}
export interface Round {
  index: number;
  metric: Metric;
  /** shown order (shuffled) */
  items: Item[];
}

export const METRIC_LABEL: Record<Metric, string> = { population: `Most people (${DATA_YEAR})`, area: "Largest area" };

/** Minimum ratio between neighbours in the true order: generous at first, tight at the end. */
const GAPS = [1.8, 1.5, 1.35, 1.25, 1.15];

export function createRounds(seed: string): Round[] {
  const rng = createRng(`rankit:${seed}`);
  const used = new Set<string>();
  return GAPS.map((gap, index) => {
    const metric: Metric = index % 2 === 0 ? "population" : "area";
    const pool: Item[] = (metric === "population" ? PEOPLE.map((c) => ({ name: c.name, value: c.pop })) : AREAS.map((c) => ({ name: c.name, value: c.area }))).filter((c) => !used.has(c.name));
    for (let k = 0; ; k++) {
      const picked = rng.shuffle(pool).slice(0, ITEMS).sort((a, b) => b.value - a.value);
      const ok = picked.every((p, i) => i === 0 || picked[i - 1]!.value / p.value >= (k < 300 ? gap : 1.05));
      // Keep the whole set within a 60x range, so it isn't five giveaways.
      const spread = picked[0]!.value / picked[ITEMS - 1]!.value;
      if (!ok || (spread > 60 && k < 300)) continue;
      picked.forEach((p) => used.add(p.name));
      let shown = rng.shuffle(picked);
      // Never show it already sorted.
      while (shown.every((p, i) => p === picked[i])) shown = rng.shuffle(picked);
      return { index, metric, items: shown };
    }
  });
}

export interface Ranking extends RoundOutcome {
  pairs: number; // correctly ordered pairs, 0..10
  perfect: boolean;
}

/** 20 per correctly ordered pair (10 pairs) plus 100 for a perfect order: up to 300 a round. */
export function scoreOrder(order: readonly Item[]): Ranking {
  let pairs = 0;
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) if (order[i]!.value > order[j]!.value) pairs++;
  const total = (order.length * (order.length - 1)) / 2;
  const perfect = pairs === total;
  return { pairs, perfect, points: pairs * 20 + (perfect ? 100 : 0), quality: pairs / total };
}

export function formatValue(metric: Metric, v: number): string {
  if (metric === "area") return `${Math.round(v).toLocaleString("en-US")} km²`;
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)} bn`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(1)} M`;
  return `${Math.round(v / 1e3)} k`;
}
