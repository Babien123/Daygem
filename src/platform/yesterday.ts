import { gamesForPuzzle } from "./schedule";
import type { GameResult } from "./types";

/** How yesterday's Daily Set went for you: only what the results say, nothing filled in. */
export interface YesterdaySummary {
  puzzle: number;
  rows: { gameId: string; score: number | null }[];
  played: number;
  total: number;
  /** Every game of the set was played, so the day's gem was collected. */
  complete: boolean;
}

/**
 * Yesterday's set joined with your results. Null when there was no yesterday (launch day) or you
 * played none of it: an empty card would only say "you missed it", which helps no one.
 */
export function yesterdaySummary(results: readonly GameResult[], today: number): YesterdaySummary | null {
  const puzzle = today - 1;
  if (puzzle < 1) return null;
  const games = gamesForPuzzle(puzzle);
  if (games.length === 0) return null;
  const rows = games.map((gameId) => {
    const r = results.find((x) => x.mode === "daily" && x.puzzle === puzzle && x.gameId === gameId);
    return { gameId, score: r ? r.score : null };
  });
  const played = rows.filter((r) => r.score !== null).length;
  if (played === 0) return null;
  return { puzzle, rows, played, total: rows.reduce((sum, r) => sum + (r.score ?? 0), 0), complete: played === rows.length };
}
