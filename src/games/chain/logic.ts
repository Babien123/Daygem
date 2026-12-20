import { comboMultiplier } from "@/games/kit/scoring";
import { tierOf, wordsOf } from "@/games/kit/words-dict";
import { isClean, isNice } from "@/games/kit/words-extra";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Chain: every word must start with the last two letters of the word before: STONE → NEAR → ARCH → CHIP.
 * An ending that leads nowhere earns a free fresh start. Ninety seconds, four or five letters a word.
 */

export const TIME_MS = 90_000;
/** The next link within this long keeps the combo going. */
export const COMBO_MS = 8000;
export const PASSES = 3;
export const BASE: Record<number, number> = { 4: 40, 5: 70 };

interface Index {
  /** pair → every accepted word starting with it (any tier, clean) */
  all: Map<string, string[]>;
  /** pair → common words starting with it (for difficulty and hints) */
  common: Map<string, string[]>;
}
let idx: Index | null = null;
function index(): Index {
  if (idx) return idx;
  const all = new Map<string, string[]>();
  const common = new Map<string, string[]>();
  const add = (m: Map<string, string[]>, w: string) => {
    const p = w.slice(0, 2);
    const list = m.get(p);
    if (list) list.push(w);
    else m.set(p, [w]);
  };
  for (const len of [4, 5] as const)
    for (const w of wordsOf(len, 2)) {
      if (!isClean(w)) continue;
      add(all, w);
      if (tierOf(w) === 0 && isNice(w)) add(common, w);
    }
  idx = { all, common };
  return idx;
}

export const startersOf = (pair: string) => index().all.get(pair) ?? [];
export const commonStartersOf = (pair: string) => index().common.get(pair) ?? [];
/** Pairs with plenty of common words: good fresh starts. */
export function easyPairs(): string[] {
  return [...index().common.entries()].filter(([, l]) => l.length >= 25).map(([p]) => p).sort();
}

export interface Chain {
  start: string;
  /** Fresh starting pairs handed out by passes and dead ends, in order. */
  fresh: string[];
}

export function createChain(seed: string): Chain {
  const rng = createRng(`chain:${seed}`);
  const easy = new Set(easyPairs());
  const starts = wordsOf(5, 0).filter((w) => isNice(w) && easy.has(w.slice(3)) && !w.endsWith("S"));
  const start = rng.pick(starts);
  const fresh = rng.shuffle([...easy].filter((p) => p !== start.slice(3))).slice(0, 40);
  return { start, fresh };
}

export type Verdict = "ok" | "start" | "length" | "word" | "dupe";
export function judge(word: string, pair: string, used: ReadonlySet<string>): Verdict {
  if (word.length < 4 || word.length > 5) return "length";
  if (!word.startsWith(pair)) return "start";
  if (used.has(word)) return "dupe";
  if (!startersOf(pair).includes(word)) return "word";
  return "ok";
}

/** Extra points for linking off an awkward pair (few common words start with it). */
export function toughBonus(pair: string): number {
  const n = commonStartersOf(pair).length;
  return n < 8 ? 40 : n < 20 ? 20 : 0;
}

/** Whether a word's ending leads anywhere at all (unused words that start with its last two letters). */
export function hasWayOn(word: string, used: ReadonlySet<string>): boolean {
  return startersOf(word.slice(-2)).some((w) => !used.has(w) && w !== word);
}

export interface Link extends RoundOutcome {
  word: string;
  base: number;
  tough: number;
  multiplier: number;
  at: number;
}

export function scoreLink(word: string, pair: string, at: number, streak: number): Link {
  const base = BASE[word.length] ?? 0;
  const tough = toughBonus(pair);
  const multiplier = comboMultiplier(streak);
  return { word, base, tough, multiplier, at, points: Math.round((base + tough) * multiplier), quality: Math.min(1, (word.length === 5 ? 0.7 : 0.45) + (tough ? 0.3 : 0)) };
}

/** Links in a row, each within COMBO_MS of the one before, not broken by a pass since. */
export function streakAt(links: readonly Link[], now: number, brokeAt: number): number {
  let n = 0;
  let t = now;
  for (let i = links.length - 1; i >= 0; i--) {
    const l = links[i]!;
    if (t - l.at > COMBO_MS || l.at < brokeAt) break;
    n++;
    t = l.at;
  }
  return n;
}

/** A hint word for the pair that isn't used and (if possible) leads on. Used by the e2e bot and the end screen. */
export function sampleFor(pair: string, used: ReadonlySet<string>): string | null {
  const pool = commonStartersOf(pair).filter((w) => !used.has(w));
  const fallback = startersOf(pair).filter((w) => !used.has(w));
  const list = pool.length ? pool : fallback;
  return list.find((w) => hasWayOn(w, new Set([...used, w]))) ?? list[0] ?? null;
}

/** At most `max` rounds for the share pattern. */
export function compactRounds(links: readonly RoundOutcome[], max = 30): RoundOutcome[] {
  if (links.length <= max) return links.map(({ quality, points }) => ({ quality, points }));
  const out: RoundOutcome[] = [];
  const per = links.length / max;
  for (let i = 0; i < max; i++) {
    const part = links.slice(Math.floor(i * per), Math.floor((i + 1) * per));
    out.push({ points: part.reduce((t, r) => t + r.points, 0), quality: part.reduce((t, r) => t + r.quality, 0) / Math.max(1, part.length) });
  }
  return out;
}
