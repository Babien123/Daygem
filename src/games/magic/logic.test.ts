import { describe, expect, it } from "vitest";
import { countSolutions, createPuzzles, LINES_COL, LINES_DIAG, LINES_ROW, lineState, PUZZLES, scorePuzzle } from "./logic";

describe("magic", () => {
  it("every puzzle has exactly one solution and matching targets", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (const seed of ["a", "b", "daily:1", "daily:2", "daily:3"]) {
        const ps = createPuzzles(seed, d);
        expect(ps).toHaveLength(PUZZLES);
        for (const p of ps) {
          expect(new Set(p.grid).size).toBe(9);
          expect(countSolutions(p)).toBe(1);
          expect(p.tiles).toEqual(p.empty.map((i) => p.grid[i]).sort((a, b) => a! - b!));
          LINES_ROW.forEach((l, k) => expect(l.reduce((t, i) => t + p.grid[i]!, 0)).toBe(p.rows[k]));
          LINES_COL.forEach((l, k) => expect(l.reduce((t, i) => t + p.grid[i]!, 0)).toBe(p.cols[k]));
          if (p.diags) LINES_DIAG.forEach((l, k) => expect(l.reduce((t, i) => t + p.grid[i]!, 0)).toBe(p.diags![k]));
        }
      }
    }
  });
  it("adds holes as it goes and diagonals at the end on normal", () => {
    const ps = createPuzzles("ramp", "normal");
    expect(ps[0]!.empty.length).toBeLessThan(ps[4]!.empty.length);
    expect(ps[0]!.diags).toBeNull();
    expect(ps[4]!.diags).not.toBeNull();
  });
  it("shows line states", () => {
    expect(lineState([1, 2, 3], [0, 1, 2], 6)).toBe("ok");
    expect(lineState([1, 2, 4], [0, 1, 2], 6)).toBe("over");
    expect(lineState([1, null, null], [0, 1, 2], 6)).toBe("open");
    expect(lineState([5, 1, null], [0, 1, 2], 6)).toBe("over");
  });
  it("scores time, moves and combo", () => {
    const p = createPuzzles("s")[0]!;
    const base = 200 + 25 * p.empty.length;
    expect(scorePuzzle(p, true, 1000, p.empty.length, p.empty.length, 0).points).toBe(base + 250);
    expect(scorePuzzle(p, true, 1000, p.empty.length + 2, p.empty.length, 0).points).toBe(base + 250 - 20);
    expect(scorePuzzle(p, true, 1000, p.empty.length, p.empty.length, 5).points).toBe(Math.round((base + 250) * 1.5));
    expect(scorePuzzle(p, false, 90000, 3, 2, 0).points).toBe(30);
  });
});
