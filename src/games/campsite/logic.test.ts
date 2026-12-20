import { describe, expect, it } from "vitest";
import { check, countSolutions, createCamps, hintCell, type Mark, matches, neighbours4, neighbours8, scoreCamp, SIZES_BY } from "./logic";

describe("campsite", () => {
  it("makes valid puzzles with exactly one solution", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "daily:7", "2026-12-19"]) {
        const camps = createCamps(seed, d);
        expect(camps.map((c) => c.size)).toEqual(SIZES_BY[d]);
        for (const c of camps) {
          const n = c.size;
          expect(c.trees.length).toBe(c.tents.length);
          expect(countSolutions(n, c.trees, c.rowCounts, c.colCounts, 5)).toBe(1);
          // Tents never touch, each sits beside a tree, and they pair up one to one.
          for (const t of c.tents) {
            expect(neighbours8(n, t).some((x) => c.tents.includes(x))).toBe(false);
            expect(neighbours4(n, t).some((x) => c.trees.includes(x))).toBe(true);
          }
          expect(matches(n, c.trees, c.tents)).toBe(true);
          expect(c.rowCounts.reduce((a, b) => a + b, 0)).toBe(c.tents.length);
          const marks = Array<Mark>(n * n).fill(0);
          c.tents.forEach((t) => (marks[t] = 1));
          expect(check(c, marks).solved).toBe(true);
        }
      }
  });
  it("is deterministic and varies by seed", () => {
    expect(createCamps("x")).toEqual(createCamps("x"));
    expect(createCamps("x")).not.toEqual(createCamps("y"));
  });
  it("matching rejects a tent that would share a tree", () => {
    // Tree in the middle of a 3×3, tents left and right of it: two tents, one tree.
    expect(matches(3, [4, 1], [3, 5])).toBe(false);
    expect(matches(3, [4, 2], [3, 5])).toBe(true);
  });
  it("flags touching tents and over-full rows, and hints fix wrong tents first", () => {
    const c = createCamps("a")[0]!;
    const n = c.size;
    const marks = Array<Mark>(n * n).fill(0);
    const t = c.tents[0]!;
    const nb = neighbours8(n, t).find((x) => !c.trees.includes(x))!;
    marks[t] = 1;
    marks[nb] = 1;
    const ch = check(c, marks);
    expect(ch.badTents.has(t)).toBe(true);
    expect(ch.solved).toBe(false);
    expect(hintCell(c, marks)).toBe(c.tents.includes(nb) ? t : nb);
  });
  it("scores speed and charges for hints", () => {
    const c = createCamps("a")[1]!;
    const fast = scoreCamp(c, true, 20_000, 0);
    const slow = scoreCamp(c, true, 200_000, 0);
    const hinted = scoreCamp(c, true, 20_000, 2);
    expect(fast.points).toBeGreaterThan(slow.points);
    expect(fast.points - hinted.points).toBe(120);
    expect(scoreCamp(c, false, 1000, 0).points).toBe(0);
    expect(fast.points).toBeLessThanOrEqual(500);
  });
});
