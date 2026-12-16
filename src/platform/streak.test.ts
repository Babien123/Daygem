import { describe, expect, it } from "vitest";
import { streakInfo } from "./streak";
import type { GameResult } from "./types";

const day = (puzzle: number): GameResult => ({ gameId: "echo", mode: "daily", seed: "x", puzzle, score: 1, rounds: [], durationMs: 1, finishedAt: "2026-12-16T10:00:00Z" });
const days = (...ps: number[]) => ps.map(day);

describe("streaks with a weekly freeze", () => {
  // Puzzle 1 = Tue 15 Dec 2026, so puzzles 7..13 are Mon 21 .. Sun 27 Dec.
  it("counts consecutive days, today included once played", () => {
    expect(streakInfo(days(1, 2, 3), 3).current).toBe(3);
    expect(streakInfo(days(1, 2), 3)).toMatchObject({ current: 2, atRisk: true, playedToday: false });
  });
  it("spends one freeze per week on a missed day", () => {
    const s = streakInfo(days(1, 2, 4, 5), 5);
    expect(s.current).toBe(4);
    expect(s.frozen.has(3)).toBe(true);
    expect(s.freezeReady).toBe(false);
    expect(s.dayState(3)).toBe("frozen");
  });
  it("a second miss in the same week breaks the streak", () => {
    expect(streakInfo(days(1, 3, 5, 6), 6).current).toBe(2);
  });
  it("a new week brings a new freeze", () => {
    // Miss 3 (week 1, frozen) and 8 (week 2, frozen).
    const s = streakInfo(days(1, 2, 4, 5, 6, 7, 9, 10), 10);
    expect(s.current).toBe(8);
    expect(s.freezeReady).toBe(false);
    expect(streakInfo(days(1, 2, 4, 5, 6), 7).freezeReady).toBe(true);
  });
  it("never freezes a streak of zero, and keeps the best", () => {
    const s = streakInfo(days(1, 2, 3, 4, 5, 9), 9);
    expect(s.current).toBe(1);
    expect(s.best).toBe(5);
    expect(s.dayState(8)).toBe("missed");
  });
  it("practice games don't count", () => {
    expect(streakInfo([{ ...day(2), mode: "practice" }], 2).current).toBe(0);
  });
});
