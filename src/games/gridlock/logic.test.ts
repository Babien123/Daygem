import { describe, expect, it } from "vitest";
import { BANK } from "./bank";
import { createPuzzles, decodeBoard, encodeBoard, isSolved, occupancy, PARS_BY, range, scoreGridlock, solve } from "./logic";

describe("gridlock", () => {
  it("every bank board is legal and solves in exactly its par", () => {
    for (const [par, list] of Object.entries(BANK)) {
      expect(list.length).toBeGreaterThanOrEqual(40);
      for (const code of list) {
        const { blocks, start } = decodeBoard(code);
        expect(encodeBoard(blocks, start)).toBe(code);
        expect(blocks[0]).toEqual({ horiz: true, len: 2, line: 2 });
        // No overlaps.
        const occ = occupancy(blocks, start);
        const filled = blocks.reduce((a, b) => a + b.len, 0);
        expect([...occ].filter((v) => v >= 0)).toHaveLength(filled);
        expect(solve(blocks, start)?.par, code).toBe(Number(par));
      }
    }
  }, 60_000);
  it("makes boards of the right pars whose path really solves them", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "daily:7"]) {
        const ps = createPuzzles(seed, d);
        expect(ps.map((p) => p.par)).toEqual(PARS_BY[d]);
        for (const p of ps) {
          expect(p.path).toHaveLength(p.par);
          const pos = [...p.start];
          for (const [i, to] of p.path) {
            const [lo, hi] = range(p.blocks, pos, i);
            expect(to).toBeGreaterThanOrEqual(lo);
            expect(to).toBeLessThanOrEqual(hi);
            pos[i] = to;
          }
          expect(isSolved(pos)).toBe(true);
        }
      }
  });
  it("scores par and speed", () => {
    const onPar = scoreGridlock(true, 8, 8, 20_000);
    const over = scoreGridlock(true, 12, 8, 20_000);
    expect(onPar.bonus).toBe(150);
    expect(over.points).toBeLessThan(onPar.points);
    expect(scoreGridlock(false, 3, 8, 1000).points).toBe(0);
  });
});
