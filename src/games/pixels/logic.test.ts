import { describe, expect, it } from "vitest";
import { cluesOf, createPuzzles, isLineSolvable, lineDone, type Mark, pictureCells, runsOf, scorePixels, SIZES_BY, solveLine } from "./logic";
import { PICTURES_10, PICTURES_8 } from "./pictures";

describe("pixels", () => {
  it("reads runs", () => {
    expect(runsOf([1, 1, 0, 1, 0, 0, 1, 1, 1])).toEqual([2, 1, 3]);
    expect(runsOf([0, 0])).toEqual([]);
  });
  it("solves a single line", () => {
    // A run of 4 in 5 cells: the middle three are certain.
    expect(solveLine([-1, -1, -1, -1, -1], [4])).toEqual([-1, 1, 1, 1, -1]);
    expect(solveLine([-1, -1, -1], [1, 1])).toEqual([1, 0, 1]);
    expect(solveLine([1, 1, -1], [1])).toBeNull();
    expect(solveLine([-1, -1, -1], [])).toEqual([0, 0, 0]);
  });
  it("every hand-drawn picture is square, full and line-solvable", () => {
    for (const [n, list] of [[8, PICTURES_8], [10, PICTURES_10]] as const)
      for (const p of list) {
        expect(p.rows, p.name).toHaveLength(n);
        p.rows.forEach((r) => expect(r, p.name).toHaveLength(n));
        const cells = pictureCells(p);
        const { rows, cols } = cluesOf(n, cells);
        expect(rows.every((r) => r.length > 0) && cols.every((c) => c.length > 0), p.name).toBe(true);
        expect(isLineSolvable(n, cells), p.name).toBe(true);
      }
  });
  it("makes line-solvable boards of the right sizes", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "daily:3", "2026-12-18"]) {
        const ps = createPuzzles(seed, d);
        expect(ps.map((p) => p.n)).toEqual(SIZES_BY[d]);
        for (const p of ps) expect(isLineSolvable(p.n, p.cells)).toBe(true);
        if (d !== "easy") expect(ps[ps.length - 1]!.name).not.toBeNull();
      }
  });
  it("knows when a line is done and scores", () => {
    const p = createPuzzles("a")[0]!;
    const marks = p.cells.map((v) => (v ? 1 : 0)) as Mark[];
    expect(lineDone(p, marks, true, 0)).toBe(true);
    expect(scorePixels(5, true, 5000, 0).points).toBeGreaterThan(scorePixels(5, true, 5000, 2).points);
    expect(scorePixels(5, false, 5000, 0).points).toBe(0);
  });
});
