import { describe, expect, it } from "vitest";
import { dailySeed, dailySetFor, dateKeyOf, puzzleNumberFor } from "./daily";
import { createRng, hashString } from "./rng";

describe("puzzle numbers", () => {
  it("launch day is No. 1 and counts up by calendar day", () => {
    expect(puzzleNumberFor("2026-12-15")).toBe(1);
    expect(puzzleNumberFor("2026-12-16")).toBe(2);
    expect(puzzleNumberFor("2027-01-01")).toBe(18);
  });

  it("is not thrown off by daylight-saving changes", () => {
    expect(puzzleNumberFor("2027-03-29") - puzzleNumberFor("2027-03-27")).toBe(2);
    expect(puzzleNumberFor("2027-10-31") - puzzleNumberFor("2027-10-30")).toBe(1);
  });

  it("uses the local calendar date", () => {
    expect(dateKeyOf(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
  });
});

describe("daily set", () => {
  const games = [
    { id: "a", category: "observation" },
    { id: "b", category: "memory" },
    { id: "c", category: "memory" },
    { id: "d", category: "geography" },
    { id: "e", category: "reaction" },
    { id: "f", category: "spatial" },
  ];

  it("fills featured categories first, then rotates the rest, never repeating a category", () => {
    const thirds = new Set<string>();
    const mem = new Set<string>();
    for (let p = 1; p < 200; p++) {
      const set = dailySetFor(p, games, 3, ["geography", "memory"]);
      expect(set[0]!.gameId).toBe("d");
      expect(["b", "c"]).toContain(set[1]!.gameId);
      mem.add(set[1]!.gameId!);
      expect(["a", "e", "f"]).toContain(set[2]!.gameId);
      thirds.add(set[2]!.gameId!);
    }
    expect(mem.size).toBe(2);
    expect(thirds.size).toBe(3);
  });

  it("leaves slots empty rather than inventing games", () => {
    const set = dailySetFor(5, [games[3]!], 3, ["geography", "memory"]);
    expect(set.map((s) => s.gameId)).toEqual(["d", null, null]);
  });

  it("gives everyone the same seed for a puzzle", () => {
    expect(dailySeed(7, "a")).toBe("daily:7:a");
  });
});

describe("rng", () => {
  it("is stable for a given seed", () => {
    const a = createRng("x");
    const b = createRng("x");
    expect([a.next(), a.next(), a.int(1, 6)]).toEqual([b.next(), b.next(), b.int(1, 6)]);
    expect(hashString("daygem")).toBe(hashString("daygem"));
  });
});
