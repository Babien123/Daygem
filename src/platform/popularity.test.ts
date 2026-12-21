import { describe, expect, it } from "vitest";
import { ratingBoost, shownRating, trendingGames, sortByPlays } from "./popularity";

const g = (...ids: string[]) => ids.map((id) => ({ id }));
const ids = (list: { id: string }[]) => list.map((x) => x.id);

describe("sortByPlays", () => {
  it("puts the most played first", () => {
    expect(ids(sortByPlays(g("a", "b", "c"), { b: 5, c: 9 }))).toEqual(["c", "b", "a"]);
  });
  it("keeps the incoming order for ties and with no counts", () => {
    expect(ids(sortByPlays(g("a", "b", "c", "d"), { c: 2, a: 2 }))).toEqual(["a", "c", "b", "d"]);
    expect(ids(sortByPlays(g("a", "b", "c"), {}))).toEqual(["a", "b", "c"]);
  });
  it("does not change the list it was given", () => {
    const list = g("a", "b");
    sortByPlays(list, { b: 1 });
    expect(ids(list)).toEqual(["a", "b"]);
  });
});

describe("trendingGames", () => {
  it("ranks played games, then fills with picks, then library order", () => {
    expect(ids(trendingGames(g("a", "b", "c", "d", "e"), { e: 3, b: 7 }, ["d", "zz"], 4))).toEqual(["b", "e", "d", "a"]);
  });
  it("is the picks when nothing has been played", () => {
    expect(ids(trendingGames(g("a", "b", "c"), {}, ["c", "a"], 2))).toEqual(["c", "a"]);
  });
  it("is capped at the size", () => {
    expect(trendingGames(g("a", "b", "c"), { a: 1, b: 1, c: 1 }, [], 2)).toHaveLength(2);
  });
});

describe("recentlyPlayed", async () => {
  const { recentlyPlayed } = await import("./recent");
  it("lists each game once, most recently played first", () => {
    const r = [
      { gameId: "a", finishedAt: "2026-12-20T10:00:00.000Z" },
      { gameId: "b", finishedAt: "2026-12-21T09:00:00.000Z" },
      { gameId: "a", finishedAt: "2026-12-21T10:00:00.000Z" },
      { gameId: "c", finishedAt: "2026-12-19T10:00:00.000Z" },
    ];
    expect(recentlyPlayed(r)).toEqual(["a", "b", "c"]);
    expect(recentlyPlayed(r, 2)).toEqual(["a", "b"]);
  });
});

describe("ratings in Trending and on cards", () => {
  it("shows an average only once enough players rated", () => {
    expect(shownRating(undefined)).toBeNull();
    expect(shownRating({ avg: 4.64, n: 4 })).toBeNull();
    expect(shownRating({ avg: 4.64, n: 5 })).toBe(4.6);
  });

  it("nudges by at most a quarter, and barely on a couple of votes", () => {
    expect(ratingBoost(undefined)).toBe(1);
    expect(ratingBoost({ avg: 5, n: 2 })).toBeLessThan(1.06);
    expect(ratingBoost({ avg: 5, n: 1000 })).toBeCloseTo(1.25, 2);
    expect(ratingBoost({ avg: 1, n: 1000 })).toBe(0.75);
    expect(ratingBoost({ avg: 3.5, n: 50 })).toBe(1);
  });

  it("lets a loved game pass a slightly more played one, but not a much more played one", () => {
    const loved = { a: { avg: 4.9, n: 60 } };
    expect(ids(trendingGames(g("a", "b"), { a: 10, b: 11 }, [], 2, loved))).toEqual(["a", "b"]);
    expect(ids(trendingGames(g("a", "b"), { a: 10, b: 20 }, [], 2, loved))).toEqual(["b", "a"]);
  });
});
