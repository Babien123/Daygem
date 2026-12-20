import { describe, expect, it } from "vitest";
import { gamesForPuzzle } from "./schedule";
import type { GameResult } from "./types";
import { yesterdaySummary } from "./yesterday";

const res = (puzzle: number, gameId: string, score: number, mode: GameResult["mode"] = "daily"): GameResult => ({
  gameId, mode, seed: "x", puzzle, score, rounds: [], durationMs: 1000, finishedAt: "2026-12-16T10:00:00Z",
});

describe("yesterday's set", () => {
  it("is nothing on launch day or when you played none of it", () => {
    expect(yesterdaySummary([], 1)).toBeNull();
    expect(yesterdaySummary([], 10)).toBeNull();
    // Today's results and practice runs don't count as yesterday.
    const [a] = gamesForPuzzle(9);
    expect(yesterdaySummary([res(10, gamesForPuzzle(10)[0]!, 500), res(9, a!, 500, "practice")], 10)).toBeNull();
  });
  it("lists every game of the set, with a gap for the ones you skipped", () => {
    const games = gamesForPuzzle(9);
    const y = yesterdaySummary([res(9, games[0]!, 400), res(9, games[1]!, 250)], 10)!;
    expect(y.puzzle).toBe(9);
    expect(y.rows.map((r) => r.gameId)).toEqual(games);
    expect(y.rows.map((r) => r.score)).toEqual([400, 250, ...games.slice(2).map(() => null)]);
    expect(y).toMatchObject({ played: 2, total: 650, complete: games.length === 2 });
  });
  it("knows a full day", () => {
    const games = gamesForPuzzle(9);
    expect(yesterdaySummary(games.map((g) => res(9, g, 100)), 10)).toMatchObject({ played: games.length, complete: true, total: games.length * 100 });
  });
});
