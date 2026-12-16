import { describe, expect, it } from "vitest";
import { canExtend, createPuzzles, scoreSolve, solved } from "./logic";

describe("thread", () => {
  it("builds solvable, deterministic puzzles", () => {
    for (const seed of ["a", "b", "c", "2026-12-15"]) {
      const ps = createPuzzles(seed);
      expect(ps.map((p) => p.size)).toEqual([5, 6, 7]);
      for (const p of ps) {
        expect(new Set(p.solution).size).toBe(p.size * p.size);
        expect(solved(p, p.solution)).toBe(true);
        // Replaying the solution step by step is always allowed.
        for (let i = 0; i < p.solution.length; i++) expect(canExtend(p, p.solution.slice(0, i), p.solution[i]!)).toBe(true);
      }
    }
    expect(createPuzzles("x")[0]!.solution).toEqual(createPuzzles("x")[0]!.solution);
  });
  it("rejects out-of-order numbers and incomplete paths", () => {
    const p = createPuzzles("z")[0]!;
    expect(solved(p, p.solution.slice(0, -1))).toBe(false);
    expect(solved(p, [...p.solution].reverse())).toBe(false);
  });
  it("scores speed", () => {
    expect(scoreSolve(5, 0).points).toBe(1000);
    expect(scoreSolve(5, null).points).toBe(0);
    expect(scoreSolve(5, 99999999).points).toBe(200);
  });
});
