import { describe, expect, it } from "vitest";
import { dayTotals, gamePoints, pageOf, placementPoints, rank, weekTotals, histogram, median, neighbours, niceCeil } from "./ranking";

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

describe("the crowd on the results screen", () => {
  it("neighbours: you with up to five rows on each side, clipped at the ends", () => {
    const ranked = rank(Array.from({ length: 15 }, (_, i) => ({ userId: `u${i}`, score: 900 - i * 10 })));
    expect(neighbours(ranked, "u7").map((r) => r.userId)).toEqual(["u2", "u3", "u4", "u5", "u6", "u7", "u8", "u9", "u10", "u11", "u12"]);
    expect(neighbours(ranked, "u0").map((r) => r.userId)).toEqual(["u0", "u1", "u2", "u3", "u4", "u5"]);
    expect(neighbours(ranked, "u14").map((r) => r.userId)).toEqual(["u9", "u10", "u11", "u12", "u13", "u14"]);
    expect(neighbours(ranked, "nobody")).toEqual([]);
    expect(neighbours(ranked, null)).toEqual([]);
  });
  it("median", () => {
    expect(median([])).toBeNull();
    expect(median([5])).toBe(5);
    expect(median([1, 9, 5])).toBe(5);
    expect(median([1, 2, 3, 10])).toBe(3);
  });
  it("niceCeil rounds up to a round number", () => {
    expect([0, 1, 7, 86, 250, 251, 980, 1000, 1001, 3412].map(niceCeil)).toEqual([1, 1, 10, 100, 250, 500, 1000, 1000, 2000, 5000]);
  });
  it("histogram: every score lands in exactly one bucket, the best in the last one it fits", () => {
    const scores = [0, 10, 520, 520, 840, 980];
    const h = histogram(scores, 10)!;
    expect(h.lo).toBe(0);
    expect(h.hi).toBe(1000);
    expect(h.counts).toEqual([2, 0, 0, 0, 0, 2, 0, 0, 1, 1]);
    expect(h.counts.reduce((a, b) => a + b, 0)).toBe(scores.length);
    expect(histogram([1000], 10)!.counts[9]).toBe(1);
    expect(histogram([], 10)).toBeNull();
    expect(histogram([0, 0], 4)).toEqual({ lo: 0, hi: 1, counts: [2, 0, 0, 0] });
  });
});
