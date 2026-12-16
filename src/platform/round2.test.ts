import { describe, expect, it } from "vitest";
import { perfectDays } from "./achievements";
import { makeReference, rivalsFor, toughestToday } from "./league";
import { archiveDays, reportWeekFor, weekReport } from "./report";
import { gamesForPuzzle } from "./schedule";
import { flameLevel, nextMilestone } from "./streak";
import { puzzlesOfWeek, weekdayOf } from "./theme";
import type { GameResult } from "./types";

const res = (puzzle: number, gameId: string, score: number, q = 0.6): GameResult => ({
  gameId, mode: "daily", seed: `daily:${puzzle}:${gameId}`, puzzle, score, rounds: [{ quality: q, points: 1 }], durationMs: 60000, finishedAt: `2026-12-${String(14 + puzzle).padStart(2, "0")}T10:00:00Z`,
});
const day = (p: number, score: number) => gamesForPuzzle(p).map((g) => res(p, g, score));

describe("rival personas", () => {
  it("every rival has a style, a look and a favourite, and five styles appear", () => {
    const rivals = rivalsFor(200, 1, makeReference([]), 10, 1);
    for (const r of rivals) {
      expect(r.persona).toBeDefined();
      expect(r.persona!.hue).toBeGreaterThanOrEqual(0);
    }
    expect(new Set(rivals.map((r) => r.persona!.style)).size).toBe(5);
  });
  it("risers get better through the week", () => {
    const rivals = rivalsFor(200, 0, makeReference([]), 100, 1).filter((r) => r.persona!.style === "rising");
    const week = puzzlesOfWeek(50).filter((p) => p >= 1);
    const g = "echo";
    const avg = (p: number) => rivals.reduce((a, r) => a + r.form!(p, g), 0) / rivals.length;
    expect(avg(week[week.length - 1]!)).toBeGreaterThan(avg(week[0]!));
  });
  it("names a toughest game from today's set", () => {
    const t = toughestToday([], 5);
    expect(t).not.toBeNull();
    expect(gamesForPuzzle(5)).toContain(t!.gameId);
  });
});

describe("streak flame", () => {
  it("grows at 3, 7, 30 and 100 days", () => {
    expect([0, 1, 3, 7, 30, 100].map(flameLevel)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(nextMilestone(1)).toBe(3);
    expect(nextMilestone(7)).toBe(14);
    expect(nextMilestone(400)).toBe(500);
  });
});

describe("perfect day", () => {
  it("needs a score above your usual in every game of the set", () => {
    const base = gamesForPuzzle(3).map((g): GameResult => ({ ...res(1, g, 500), mode: "practice", puzzle: undefined, finishedAt: "2026-12-15T09:00:00Z" }));
    expect(perfectDays([...base, ...day(3, 900)])).toEqual([3]);
    const mixed = [...base, ...gamesForPuzzle(3).map((g, i) => res(3, g, i === 0 ? 100 : 900))];
    expect(perfectDays(mixed)).toEqual([]);
  });
});

describe("weekly report", () => {
  it("shows this week on Sunday and last week otherwise", () => {
    const sunday = Array.from({ length: 14 }, (_, i) => i + 1).find((p) => weekdayOf(p) === 0)!;
    expect(reportWeekFor(sunday)).toBe(sunday);
    expect(reportWeekFor(sunday + 1)).toBe(sunday);
  });
  it("adds up the week", () => {
    const results = [...day(1, 100), ...day(2, 300)];
    const r = weekReport(results, 2, 3, null);
    expect(r.daysPlayed).toBe(2);
    expect(r.total).toBe(gamesForPuzzle(1).length * 100 + gamesForPuzzle(2).length * 300);
    expect(r.bestDay!.puzzle).toBe(2);
    expect(r.categories.length).toBeGreaterThan(0);
  });
  it("lists every earlier set in the archive, newest first", () => {
    const a = archiveDays(5);
    expect(a.map((d) => d.puzzle)).toEqual([4, 3, 2, 1]);
    expect(a[0]!.games).toEqual(gamesForPuzzle(4));
  });
});
