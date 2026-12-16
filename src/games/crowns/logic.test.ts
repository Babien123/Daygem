import { describe, expect, it } from "vitest";
import { conflicts, countSolutions, createPuzzles, type Mark, solved } from "./logic";

describe("crowns", () => {
  it("makes uniquely solvable puzzles with n regions", () => {
    for (const seed of ["a", "b", "2026-12-15"]) {
      for (const p of createPuzzles(seed)) {
        expect(new Set(p.regions).size).toBe(p.size);
        expect(countSolutions(p.size, p.regions)).toBe(1);
        const marks = Array<Mark>(p.size * p.size).fill(0);
        p.solution.forEach((c, r) => (marks[r * p.size + c] = 2));
        expect(solved(p, marks)).toBe(true);
      }
    }
  });
  it("flags touching crowns", () => {
    const p = createPuzzles("a")[0]!;
    const marks = Array<Mark>(p.size * p.size).fill(0);
    marks[0] = 2;
    marks[p.size + 1] = 2;
    expect(conflicts(p, marks).size).toBe(2);
  });
});

describe("crowns difficulty", () => {
  it("easy and hard make unique puzzles of their sizes, normal is unchanged", () => {
    expect(createPuzzles("a", "normal")).toEqual(createPuzzles("a"));
    for (const d of ["easy", "hard"] as const) {
      const ps = createPuzzles("x1", d);
      expect(ps.map((p) => p.size)).toEqual(d === "easy" ? [5, 5, 6] : [8, 9, 9]);
      for (const p of ps) expect(countSolutions(p.size, p.regions)).toBe(1);
    }
  });
});
