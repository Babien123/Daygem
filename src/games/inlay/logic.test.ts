import { describe, expect, it } from "vitest";
import { canon, createPuzzles, fit, key, normalize, PLANS, PUZZLES, rotate, rotateN, scorePuzzle, shapeKey } from "./logic";

describe("inlay", () => {
  it("turns pieces", () => {
    const L = normalize([[0, 0], [0, 1], [0, 2], [1, 2]]);
    expect(shapeKey(rotateN(L, 4))).toBe(shapeKey(L));
    expect(shapeKey(rotate(L))).toBe(shapeKey([[0, 0], [1, 0], [2, 0], [0, 1]]));
    expect(canon(rotate(L))).toBe(canon(L));
  });

  it("puzzles are cut from a real tiling", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (let s = 0; s < 30; s++) {
        const ps = createPuzzles(`s${s}`, d);
        expect(ps).toHaveLength(PUZZLES);
        ps.forEach((p, i) => {
          expect(p.pieces.length).toBe(PLANS[d][i]!.sizes.length);
          const shape = new Set(p.shape);
          const used = new Map<string, number>();
          for (const pc of p.pieces) {
            // The tray shape turned by `turns` is the home shape.
            expect(shapeKey(rotateN(pc.cells, pc.turns))).toBe(shapeKey(pc.home));
            const n = normalize(pc.home);
            const ox = Math.min(...pc.home.map((c) => c[0]));
            const oy = Math.min(...pc.home.map((c) => c[1]));
            const at = fit(shape, used, n, ox, oy);
            expect(at).not.toBeNull();
            for (const k of at!) used.set(k, pc.id);
          }
          expect(used.size).toBe(p.shape.length);
          expect(p.cols).toBeLessThanOrEqual(6);
          expect(p.rows).toBeLessThanOrEqual(6);
          expect(shape.has(key(0, 0)) || p.shape.some((k) => k.startsWith("0,"))).toBe(true);
        });
      }
  });

  it("fit refuses overlaps and the outside", () => {
    const shape = new Set(["0,0", "1,0", "0,1", "1,1"]);
    const used = new Map([["0,0", 3]]);
    expect(fit(shape, used, [[0, 0], [1, 0]], 0, 0)).toBeNull();
    expect(fit(shape, used, [[0, 0], [1, 0]], 0, 0, 3)).toEqual(["0,0", "1,0"]);
    expect(fit(shape, used, [[0, 0], [1, 0]], 1, 1)).toBeNull();
  });

  it("scores", () => {
    const p = createPuzzles("x")[0]!;
    const n = p.shape.length;
    expect(scorePuzzle(p, n, 0, 0).points).toBe(200);
    expect(scorePuzzle(p, n, p.ms, 0).points).toBe(120);
    expect(scorePuzzle(p, n, 0, 9).points).toBe(280);
    expect(scorePuzzle(p, Math.floor(n / 2), 0, 0)).toMatchObject({ solved: false, points: Math.round((60 * Math.floor(n / 2)) / n) });
  });
});
