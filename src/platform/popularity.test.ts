import { describe, expect, it } from "vitest";
import { trendingGames, sortByPlays } from "./popularity";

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
