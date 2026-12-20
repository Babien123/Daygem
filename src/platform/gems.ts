import { perfectDays } from "./achievements";
import { gamesForPuzzle } from "./schedule";
import { puzzlesOfWeek } from "./theme";
import type { GameResult } from "./types";

/**
 * Gems: the platform's collectible and its league ladder.
 *
 *  - League tiers are named after gems, cheapest first (Quartz … Diamond).
 *  - Every day has a "gem of the day". Finish every game of that day's Daily Set and you collect it.
 *    If you also beat your usual score in all of them (a perfect day), it's a flawless gem.
 *  - Rarer gems come up less often, so a Diamond day is a small event. Same gem for everyone on a day.
 *
 * Everything is computed from results, like achievements: nothing stored, nothing to fake.
 */

export { GEMS, gemById, gemOfDay, type Gem, type GemId } from "./gem-list";
import { GEMS, gemOfDay, type Gem } from "./gem-list";

export interface CollectedGem {
  puzzle: number;
  gem: Gem;
  flawless: boolean;
}

/** Puzzles where every game of the set was played as a daily. */
function completedDays(results: readonly GameResult[]): number[] {
  const byPuzzle = new Map<number, Set<string>>();
  for (const r of results) {
    if (r.mode !== "daily" || !r.puzzle) continue;
    const ids = byPuzzle.get(r.puzzle) ?? new Set<string>();
    ids.add(r.gameId);
    byPuzzle.set(r.puzzle, ids);
  }
  return [...byPuzzle.entries()]
    .filter(([p, ids]) => {
      const games = gamesForPuzzle(p);
      return games.length > 0 && games.every((g) => ids.has(g));
    })
    .map(([p]) => p)
    .sort((a, b) => a - b);
}

/** Every gem you've collected, oldest first. */
export function collectedGems(results: readonly GameResult[]): CollectedGem[] {
  const perfect = new Set(perfectDays(results));
  return completedDays(results).map((puzzle) => ({ puzzle, gem: gemOfDay(puzzle), flawless: perfect.has(puzzle) }));
}

export interface GemCollection {
  all: CollectedGem[];
  /** Count per gem, in ladder order. */
  counts: { gem: Gem; count: number; flawless: number }[];
  total: number;
  flawless: number;
  /** Kinds you have at least one of. */
  kinds: number;
}

export function gemCollection(results: readonly GameResult[]): GemCollection {
  const all = collectedGems(results);
  const counts = GEMS.map((gem) => {
    const mine = all.filter((c) => c.gem.id === gem.id);
    return { gem, count: mine.length, flawless: mine.filter((c) => c.flawless).length };
  });
  return { all, counts, total: all.length, flawless: all.filter((c) => c.flawless).length, kinds: counts.filter((c) => c.count > 0).length };
}

/** The gem for today, and whether you have it yet. */
export function todaysGem(results: readonly GameResult[], puzzle: number): { gem: Gem; collected: CollectedGem | null } {
  return { gem: gemOfDay(puzzle), collected: collectedGems(results).find((c) => c.puzzle === puzzle) ?? null };
}

/** One day of this week's row of gems. */
export interface WeekGemDay {
  /** Puzzle number, or null for a day before launch. */
  puzzle: number | null;
  /** M T W T F S S */
  letter: string;
  gem: Gem | null;
  /** collected: you have it. missed: the day passed without it. today / ahead: still open. */
  state: "collected" | "missed" | "today" | "ahead" | "none";
  /** Shards so far (today only; a collected day is 3). */
  shards: number;
  flawless: boolean;
}

const WEEK_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

/** This week's seven gems, Monday first: which you have, which you missed, and what is still to come. */
export function weekGems(results: readonly GameResult[], today: number): WeekGemDay[] {
  const mine = new Map(collectedGems(results).map((c) => [c.puzzle, c]));
  return puzzlesOfWeek(today).map((p, i) => {
    const letter = WEEK_LETTERS[i]!;
    if (p < 1) return { puzzle: null, letter, gem: null, state: "none", shards: 0, flawless: false };
    const got = mine.get(p);
    const gem = gemOfDay(p);
    if (got) return { puzzle: p, letter, gem, state: "collected", shards: 3, flawless: got.flawless };
    if (p < today) return { puzzle: p, letter, gem, state: "missed", shards: 0, flawless: false };
    if (p > today) return { puzzle: p, letter, gem, state: "ahead", shards: 0, flawless: false };
    const games = gamesForPuzzle(p);
    const played = new Set(results.filter((r) => r.mode === "daily" && r.puzzle === p).map((r) => r.gameId));
    return { puzzle: p, letter, gem, state: "today", shards: Math.min(3, games.filter((g) => played.has(g)).length), flawless: false };
  });
}
