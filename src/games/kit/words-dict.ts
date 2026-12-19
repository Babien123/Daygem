import { COMMON4, COMMON5, EXTRA4, EXTRA5, KNOWN4, KNOWN5 } from "./words-lexicon";

/**
 * Lookups over the shared 4- and 5-letter word lists (built once, on first use).
 * Tier 0 = common (SCOWL 10/20), 1 = everyday (35), 2 = valid but rarer (40/50).
 */
export type Tier = 0 | 1 | 2;
let tiers: Map<string, Tier> | null = null;

function table(): Map<string, Tier> {
  if (tiers) return tiers;
  tiers = new Map();
  const add = (list: string, t: Tier) => {
    for (const w of list.split(" ")) if (w && !tiers!.has(w)) tiers!.set(w, t);
  };
  add(COMMON4, 0);
  add(COMMON5, 0);
  add(KNOWN4, 1);
  add(KNOWN5, 1);
  add(EXTRA4, 2);
  add(EXTRA5, 2);
  return tiers;
}

/** Tier of a 4/5-letter word, or undefined when it isn't in the lists. */
export const tierOf = (w: string): Tier | undefined => table().get(w.toUpperCase());
export const isWord = (w: string) => tierOf(w) !== undefined;

const cache = new Map<string, string[]>();
/** All words of a length at or below a tier, in a fixed order. */
export function wordsOf(len: 4 | 5, maxTier: Tier): string[] {
  const key = `${len}:${maxTier}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const out: string[] = [];
  for (const [w, t] of table()) if (w.length === len && t <= maxTier) out.push(w);
  out.sort();
  cache.set(key, out);
  return out;
}

const adj = new Map<string, string[]>();
/** Words one letter away (same length), any tier. Memoised: ladders walk the same graph again and again. */
export function neighbours(w: string): string[] {
  const hit = adj.get(w);
  if (hit) return hit;
  const t = table();
  const out: string[] = [];
  for (let i = 0; i < w.length; i++)
    for (let c = 65; c < 91; c++) {
      const ch = String.fromCharCode(c);
      if (ch === w[i]) continue;
      const n = w.slice(0, i) + ch + w.slice(i + 1);
      if (t.has(n)) out.push(n);
    }
  adj.set(w, out);
  return out;
}
