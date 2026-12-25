import { describe, expect, it } from "vitest";
import { flameStrength, streakInfo } from "./streak";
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
  const caughtUp = (puzzle: number): GameResult => ({ ...day(puzzle), mode: "ghost", rescue: true });
  it("offers to catch up yesterday when the freeze is already spent, and saves the streak", () => {
    // Freeze spent on 9, then 11 missed (same week).
    const rs = days(7, 8, 10);
    expect(streakInfo(rs, 12)).toMatchObject({ current: 0, rescue: { puzzle: 11, kind: "lost", streak: 3, after: 4 } });
    const s = streakInfo([...rs, caughtUp(11)], 12);
    expect(s).toMatchObject({ current: 4, atRisk: true, rescue: null, rescueReady: false, freezeUsedOn: 9 });
    expect(s.dayState(11)).toBe("played");
    // Having played today already doesn't stop it.
    expect(streakInfo([...rs, day(12)], 12)).toMatchObject({ current: 1, rescue: { after: 5 } });
    expect(streakInfo([...rs, day(12), caughtUp(11)], 12).current).toBe(5);
  });
  it("only the day after: the offer is gone two days later", () => {
    expect(streakInfo(days(7, 8, 10), 13).rescue).toBeNull();
    expect(streakInfo(days(7, 8, 10, 12), 13).rescue).toBeNull();
  });
  it("catching up a frozen day gives the freeze back", () => {
    expect(streakInfo(days(7, 8), 10)).toMatchObject({ current: 2, freezeReady: false, rescue: { puzzle: 9, kind: "frozen", streak: 2, after: 3 } });
    expect(streakInfo([...days(7, 8), caughtUp(9)], 10)).toMatchObject({ current: 3, freezeReady: true, rescue: null });
  });
  it("one catch-up per week, counted by the missed day", () => {
    const rs = [...days(7, 9, 11), caughtUp(8)]; // 10 is then frozen, 12 missed
    expect(streakInfo(rs, 11)).toMatchObject({ current: 4, freezeUsedOn: 10, rescue: null });
    expect(streakInfo(rs, 13)).toMatchObject({ current: 0, rescue: null });
    expect(streakInfo([...rs, caughtUp(12)], 13).current).toBe(0);
    // Sunday (13) caught up on Monday uses last week's; the new week has its own.
    expect(streakInfo([...days(7, 8, 9, 10, 11, 12), caughtUp(13)], 14)).toMatchObject({ current: 7, rescueReady: true, freezeReady: true });
  });
  it("has nothing to offer without a streak, and an ordinary duel never counts", () => {
    expect(streakInfo([], 5).rescue).toBeNull();
    expect(streakInfo(days(7, 8, 9), 10).rescue).toBeNull();
    expect(streakInfo([...days(7, 8, 10), { ...day(11), mode: "ghost" }], 12).current).toBe(0);
  });
  it("practice games don't count", () => {
    expect(streakInfo([{ ...day(2), mode: "practice" }], 2).current).toBe(0);
  });
});

describe("flameStrength", () => {
  it("grows with the streak and levels out", () => {
    const at = [1, 3, 7, 14, 30, 100].map(flameStrength);
    at.slice(1).forEach((v, i) => expect(v).toBeGreaterThan(at[i]!));
    expect(flameStrength(0)).toBe(flameStrength(1));
    expect(flameStrength(5000)).toBe(1.35);
  });
});
