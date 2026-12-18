import { describe, expect, it } from "vitest";
import { dayTotals, gamePoints, pageOf, placementPoints, rank, weekTotals } from "./ranking";

describe("rank", () => {
  it("sorts high first and shares ranks on ties", () => {
    const r = rank([
      { userId: "a", score: 5 },
      { userId: "b", score: 9 },
      { userId: "c", score: 5 },
      { userId: "d", score: 1 },
    ]);
    expect(r.map((x) => [x.userId, x.rank])).toEqual([
      ["b", 1],
      ["a", 2],
      ["c", 2],
      ["d", 4],
    ]);
  });
});

describe("placement points", () => {
  it("is 1000 for beating everyone, 0 for last, 1000 when alone", () => {
    expect(placementPoints(4, 5)).toBe(1000);
    expect(placementPoints(0, 5)).toBe(0);
    expect(placementPoints(2, 5)).toBe(500);
    expect(placementPoints(0, 1)).toBe(1000);
  });
  it("counts a tie as half a win", () => {
    const p = gamePoints([
      { userId: "a", score: 10 },
      { userId: "b", score: 10 },
      { userId: "c", score: 3 },
    ]);
    expect(p.get("a")).toBe(750);
    expect(p.get("b")).toBe(750);
    expect(p.get("c")).toBe(0);
    const two = gamePoints([
      { userId: "a", score: 5 },
      { userId: "b", score: 5 },
    ]);
    expect([two.get("a"), two.get("b")]).toEqual([500, 500]);
  });
});

describe("day and week totals", () => {
  it("sums placement points per player, not raw scores", () => {
    const t = dayTotals([
      { userId: "a", gameId: "x", score: 100_000 },
      { userId: "b", gameId: "x", score: 10 },
      { userId: "a", gameId: "y", score: 1 },
      { userId: "b", gameId: "y", score: 2 },
      { userId: "b", gameId: "z", score: 7 },
    ]);
    const by = Object.fromEntries(t.map((r) => [r.userId, r]));
    expect(by.a).toEqual({ userId: "a", score: 1000, games: 2 });
    expect(by.b).toEqual({ userId: "b", score: 2000, games: 3 });
  });
  it("keeps the best five days of the week", () => {
    const days = [100, 900, 300, 700, 500, 200, 800].map((score) => [{ userId: "a", score }]);
    expect(weekTotals(days)).toEqual([{ userId: "a", score: 900 + 800 + 700 + 500 + 300, games: 7 }]);
  });
});

describe("pageOf", () => {
  const ranked = rank(Array.from({ length: 30 }, (_, i) => ({ userId: `u${i}`, score: 1000 - i })));
  it("shows the top ten and you with two neighbours when you are further down", () => {
    const v = pageOf(ranked, "u20");
    expect(v.top).toHaveLength(10);
    expect(v.around.map((r) => r.userId)).toEqual(["u18", "u19", "u20", "u21", "u22"]);
    expect(v.me?.rank).toBe(21);
  });
  it("needs no extra rows when you are in the top ten, and none for a visitor", () => {
    expect(pageOf(ranked, "u3").around).toEqual([]);
    expect(pageOf(ranked, null).me).toBeNull();
  });
  it("does not repeat top rows when you are just below them", () => {
    expect(pageOf(ranked, "u10").around[0]!.userId).toBe("u10");
  });
});
