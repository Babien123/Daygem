import { describe, expect, it } from "vitest";
import { BOARDS_BY, blockers, countSolutions, createPuzzles, degrees, edgesOf, isSolved } from "./logic";

describe("bridges", () => {
  it("finds edges and crossings", () => {
    // A plus shape: left-right and top-bottom pairs cross in the middle.
    const isl = [{ r: 1, c: 0 }, { r: 1, c: 2 }, { r: 0, c: 1 }, { r: 2, c: 1 }];
    const { edges, crossings } = edgesOf(3, 3, isl);
    expect(edges).toHaveLength(2);
    expect(crossings).toHaveLength(1);
  });
  it("makes unique, connected, crossing-free puzzles", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "daily:4", "2026-12-18"]) {
        const ps = createPuzzles(seed, d);
        expect(ps).toHaveLength(BOARDS_BY[d].length);
        ps.forEach((p, k) => {
          expect(p.islands.length).toBeGreaterThanOrEqual(BOARDS_BY[d][k]![1] - 1);
          expect(countSolutions(p.islands, p.edges, p.crossings)).toBe(1);
          expect(isSolved(p, p.solution)).toBe(true);
          p.solution.forEach((v, i) => v > 0 && expect(blockers(p, p.solution, i)).toEqual([]));
          expect(degrees(p, p.solution)).toEqual(p.islands.map((x) => x.need));
          // Trimmed: islands touch every edge of the board.
          expect(Math.min(...p.islands.map((x) => x.r))).toBe(0);
          expect(Math.max(...p.islands.map((x) => x.c))).toBe(p.cols - 1);
        });
      }
  });
  it("is not solved when disconnected", () => {
    const p = createPuzzles("a")[0]!;
    expect(isSolved(p, p.edges.map(() => 0))).toBe(false);
  });
});
