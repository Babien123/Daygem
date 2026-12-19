import { describe, expect, it } from "vitest";
import { BOARDS, createBoards, flow, isSolved, PLANS, rotate, rotateBy, scoreBoard, tapsBetween } from "./logic";

describe("pipes", () => {
  it("rotates arms clockwise", () => {
    expect(rotate(1)).toBe(2); // N -> E
    expect(rotate(8)).toBe(1); // W -> N
    expect(rotateBy(5, 1)).toBe(10); // straight N-S -> E-W
    expect(tapsBetween(5, 5)).toBe(0);
    expect(tapsBetween(1, 8)).toBe(3);
  });
  it("every board is solvable, a tree, scrambled, and par is reachable", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (let k = 0; k < 25; k++) {
        const boards = createBoards(`s${k}`, d);
        expect(boards).toHaveLength(BOARDS);
        boards.forEach((b, i) => {
          expect(b.n).toBe(PLANS[d][i]!.n);
          expect(isSolved(b.solution, b.n, b.source)).toBe(true);
          expect(isSolved(b.start, b.n, b.source)).toBe(false);
          const armsTotal = b.solution.reduce((t, m) => t + [1, 2, 4, 8].filter((x) => m & x).length, 0);
          expect(armsTotal).toBe(2 * (b.n * b.n - 1));
          const fixed = b.start.map((m, c) => rotateBy(m, tapsBetween(m, b.solution[c]!)));
          expect(fixed).toEqual(b.solution);
          expect(b.par).toBe(b.start.reduce((t, m, c) => t + tapsBetween(m, b.solution[c]!), 0));
          expect(b.outlets.length).toBeGreaterThan(0);
          expect(b.outlets).not.toContain(b.source);
        });
      }
  });
  it("partial flow", () => {
    const b = createBoards("x")[0]!;
    expect(flow(b.start, b.n, b.source).size).toBeLessThan(b.n * b.n);
  });
  it("scores", () => {
    const b = createBoards("x")[0]!;
    const fast = scoreBoard(b, true, b.par, b.n * b.n, 1000, 0);
    expect(fast.points).toBe(100 + 150 + 60);
    const sloppy = scoreBoard(b, true, b.par + 20, b.n * b.n, b.ms, 3);
    expect(sloppy.points).toBe(Math.round(100 * 1.3));
    const fail = scoreBoard(b, false, 3, (b.n * b.n) / 2, b.ms, 0);
    expect(fail.points).toBe(20);
    expect(fail.quality).toBeLessThan(0.5);
  });
});
