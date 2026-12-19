import { describe, expect, it } from "vitest";
import { boxOf, countSolutions, createPuzzles, GIVENS_BY, PEERS, scoreSixes, solveWithSingles } from "./logic";

describe("sixes", () => {
  it("peers and boxes are right", () => {
    expect(PEERS.every((p) => p.length === 12)).toBe(true);
    expect([0, 2, 3, 6, 9, 35].map(boxOf)).toEqual([0, 0, 1, 0, 1, 5]);
  });
  it("makes valid, unique, guess-free grids at every difficulty", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "daily:12", "2026-12-18"]) {
        const ps = createPuzzles(seed, d);
        expect(ps).toHaveLength(GIVENS_BY[d].length);
        for (const p of ps) {
          // A valid solution: every peer differs.
          p.solution.forEach((v, i) => expect(PEERS[i]!.every((j) => p.solution[j] !== v)).toBe(true));
          p.givens.forEach((v, i) => v && expect(v).toBe(p.solution[i]));
          expect(countSolutions(p.givens)).toBe(1);
          expect(solveWithSingles(p.givens)).toEqual(p.solution);
          expect(36 - p.empties).toBeLessThanOrEqual(GIVENS_BY[d][0]! );
        }
        // Grids get harder (fewer clues).
        expect(ps[2]!.empties).toBeGreaterThanOrEqual(ps[0]!.empties);
      }
  });
  it("is deterministic", () => {
    expect(createPuzzles("x")).toEqual(createPuzzles("x", "normal"));
    expect(createPuzzles("x")).toEqual(createPuzzles("x"));
  });
  it("scores speed and mistakes", () => {
    const p = createPuzzles("a")[0]!;
    const fast = scoreSixes(p, true, 10_000, 0);
    const slow = scoreSixes(p, true, 10 * 60_000, 0);
    const sloppy = scoreSixes(p, true, 10_000, 3);
    expect(fast.points).toBeGreaterThan(slow.points);
    expect(sloppy.points).toBe(fast.points - 120);
    expect(slow.points).toBe(200);
    expect(scoreSixes(p, false, 1000, 0).points).toBe(0);
  });
});
