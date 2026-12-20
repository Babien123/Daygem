import { describe, expect, it } from "vitest";
import { collectedGems, gemCollection, gemOfDay, GEMS, todaysGem, weekGems } from "./gems";
import { TIERS } from "./league";
import { gamesForPuzzle } from "./schedule";
import type { GameResult } from "./types";

const res = (puzzle: number, gameId: string, score: number, finishedAt = "2026-12-16T10:00:00Z"): GameResult => ({
  gameId, mode: "daily", seed: "x", puzzle, score, rounds: [{ quality: 1, points: score }], durationMs: 1000, finishedAt,
});
const fullDay = (p: number, score = 500) => gamesForPuzzle(p).map((g) => res(p, g, score));

describe("gems", () => {
  it("names the league tiers after gems, cheapest first", () => {
    expect(TIERS).toEqual(["Quartz", "Topaz", "Amethyst", "Emerald", "Sapphire", "Ruby", "Diamond"]);
    expect(TIERS).toHaveLength(7);
  });
  it("gives the same gem of the day to everyone and never repeats two days running", () => {
    for (let p = 2; p < 400; p++) {
      expect(gemOfDay(p).id).toBe(gemOfDay(p).id);
      expect(gemOfDay(p).id).not.toBe(gemOfDay(p - 1).id);
    }
  });
  it("makes rare gems rarer", () => {
    const n = (id: string) => Array.from({ length: 2000 }, (_, i) => gemOfDay(i + 1)).filter((g) => g.id === id).length;
    expect(n("quartz")).toBeGreaterThan(n("ruby"));
    expect(n("ruby")).toBeGreaterThan(n("diamond"));
    expect(n("diamond")).toBeGreaterThan(0);
  });
  it("collects a gem only when the whole set is done", () => {
    const p = 40;
    const games = gamesForPuzzle(p);
    const partial = games.slice(0, -1).map((g) => res(p, g, 500));
    expect(collectedGems(partial)).toEqual([]);
    expect(todaysGem(partial, p).collected).toBeNull();
    const all = fullDay(p);
    expect(collectedGems(all)).toEqual([{ puzzle: p, gem: gemOfDay(p), flawless: false }]);
    expect(todaysGem(all, p).collected?.gem.id).toBe(gemOfDay(p).id);
  });
  it("ignores practice runs", () => {
    const p = 41;
    const rs = gamesForPuzzle(p).map((g) => ({ ...res(p, g, 500), mode: "practice" as const }));
    expect(collectedGems(rs)).toEqual([]);
  });
  it("marks a gem flawless when every game beat your usual", () => {
    // Earlier days set a usual of 100 in each game; then a full day well above it.
    const p = 60;
    const history = gamesForPuzzle(p).map((g, i) => res(p - 5 - i, g, 100, "2026-01-01T10:00:00Z"));
    const day = fullDay(p, 900);
    const c = collectedGems([...history, ...day]).find((x) => x.puzzle === p);
    expect(c?.flawless).toBe(true);
  });
  it("counts the collection per kind", () => {
    const rs = [...fullDay(10), ...fullDay(11), ...fullDay(12)];
    const c = gemCollection(rs);
    expect(c.total).toBe(3);
    expect(c.counts.map((x) => x.gem.id)).toEqual(GEMS.map((g) => g.id));
    expect(c.counts.reduce((t, x) => t + x.count, 0)).toBe(3);
    expect(c.kinds).toBeGreaterThanOrEqual(2);
  });
});

describe("this week's gems", () => {
  it("is seven days, Monday first, with today in its place", () => {
    for (const today of [1, 5, 12, 40]) {
      const week = weekGems([], today);
      expect(week).toHaveLength(7);
      expect(week.map((d) => d.letter).join("")).toBe("MTWTFSS");
      expect(week.filter((d) => d.state === "today").map((d) => d.puzzle)).toEqual([today]);
      // Days run in order, and none before launch has a gem.
      for (const d of week) if (d.puzzle === null) expect(d.gem).toBeNull();
    }
  });
  it("marks collected, missed and coming days from results only", () => {
    const today = 40;
    const week = weekGems([...fullDay(today - 1), res(today, gamesForPuzzle(today)[0]!, 100)], today);
    const at = (p: number) => week.find((d) => d.puzzle === p);
    if (at(today - 1)) expect(at(today - 1)).toMatchObject({ state: "collected", shards: 3 });
    if (at(today - 2)) expect(at(today - 2)!.state).toBe("missed");
    if (at(today + 1)) expect(at(today + 1)!.state).toBe("ahead");
    expect(at(today)).toMatchObject({ state: "today", shards: 1 });
  });
});
