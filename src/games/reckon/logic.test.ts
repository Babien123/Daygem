import { describe, expect, it } from "vitest";
import { apply, createPuzzles, PUZZLES, scoreSolve, solve } from "./logic";

describe("reckon", () => {
  it("keeps results whole and positive", () => {
    expect(apply(7, "-", 9)).toBeNull();
    expect(apply(9, "÷", 2)).toBeNull();
    expect(apply(9, "÷", 3)).toBe(3);
    expect(apply(6, "×", 7)).toBe(42);
  });
  it("every puzzle is solvable but not in one step", () => {
    for (let s = 0; s < 100; s++) {
      const p = createPuzzles(`s${s}`);
      expect(p).toEqual(createPuzzles(`s${s}`));
      expect(p).toHaveLength(PUZZLES);
      for (const x of p) {
        expect(x.numbers).toHaveLength(4);
        expect(x.target).toBeGreaterThanOrEqual(12);
        expect(x.target).toBeLessThanOrEqual(150);
        expect(solve(x.numbers, x.target)).not.toBeNull();
        expect(solve(x.numbers, x.target, 1)).toBeNull();
        expect(x.solution.length).toBeGreaterThanOrEqual(2);
      }
    }
  });
  it("scores faster solves higher", () => {
    expect(scoreSolve(3000).points).toBe(500);
    expect(scoreSolve(20_000).points).toBeGreaterThan(scoreSolve(35_000).points);
    expect(scoreSolve(null).points).toBe(0);
  });
});
