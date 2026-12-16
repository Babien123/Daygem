import { describe, expect, it } from "vitest";
import { board, createPuzzles, hintMove, par, PARS, PARS_BY, press, scorePuzzle, SIZES, solution } from "./logic";

/** Breadth-first search over every board, to check the algebraic solver against brute force. */
function bfs(n: number): Int8Array {
  const b = board(n);
  const d = new Int8Array(1 << b.cells).fill(-1);
  d[0] = 0;
  let frontier = [0];
  while (frontier.length) {
    const next: number[] = [];
    for (const s of frontier)
      for (const m of b.masks) {
        const t = s ^ m;
        if (d[t] === -1) {
          d[t] = d[s]! + 1;
          next.push(t);
        }
      }
    frontier = next;
  }
  return d;
}

describe("blackout", () => {
  it("masks flip a plus shape", () => {
    const b = board(4);
    expect(b.masks[0]).toBe(0b10011);
    expect(b.masks[5]!.toString(2).split("1").length - 1).toBe(5);
  });
  it("the solver's par matches brute-force search on 3×3 and 4×4", () => {
    for (const n of [3, 4]) {
      const d = bfs(n);
      for (let s = 0; s < d.length; s++) expect(par(n, s)).toBe(d[s]);
    }
  });
  it("5×5 has unsolvable boards and the solver says so", () => {
    // A single lit corner can't be cleared on 5×5 (the classic result).
    expect(par(5, 1)).toBe(-1);
    expect(par(5, board(5).masks[12]!)).toBe(1);
  });
  for (const diff of ["easy", "normal", "hard"] as const) {
    it(`${diff} puzzles hit their par and the solution solves them`, () => {
      for (let s = 0; s < 30; s++) {
        const ps = createPuzzles(`s${s}`, diff);
        expect(ps.map((p) => p.par)).toEqual(PARS_BY[diff]);
        for (const p of ps) {
          expect(p.n).toBe(SIZES[diff]);
          const b = board(p.n);
          const sol = solution(p.n, p.start);
          expect(sol).toHaveLength(p.par);
          expect(sol.reduce((st, i) => press(b, st, i), p.start)).toBe(0);
          expect(hintMove(p.n, 0)).toBeNull();
        }
      }
    });
  }
  it("normal boards are unchanged by the difficulty work (dailies stay stable)", () => {
    expect(PARS).toEqual([3, 4, 5, 6, 7]);
    expect(createPuzzles("daily:2:blackout")).toEqual(createPuzzles("daily:2:blackout", "normal"));
  });
  it("scores solving, efficiency, speed and hints", () => {
    expect(scorePuzzle(true, 5, 5, 1000, 0).points).toBe(400);
    expect(scorePuzzle(true, 10, 5, 1000, 0).points).toBe(350);
    expect(scorePuzzle(true, 5, 5, 1000, 2).points).toBe(300);
    expect(scorePuzzle(false, 3, 5, 1000, 0).points).toBe(0);
  });
});
