import { describe, expect, it } from "vitest";
import { createPies, isSolved, PIES, scorePie, slicesOf, solutions } from "./logic";

describe("slices", () => {
  it("cuts a pie into slices, wrapping round", () => {
    expect(slicesOf(6, [1, 4])).toEqual([[2, 3, 4], [5, 0, 1]]);
    expect(slicesOf(6, [3])).toEqual([]);
    expect(isSolved({ wedges: [1, 2, 3, 3, 2, 1], k: 2 }, [2, 5])).toBe(true);
    expect(isSolved({ wedges: [1, 2, 3, 3, 2, 1], k: 2 }, [1, 4])).toBe(false);
  });

  it("every pie has exactly one way to cut it, with the stored share", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (let s = 0; s < 25; s++) {
        const pies = createPies(`t${s}`, d);
        expect(pies).toHaveLength(PIES);
        for (const p of pies) {
          expect(solutions(p)).toEqual([p.cuts]);
          expect(p.wedges.reduce((a, b) => a + b, 0)).toBe(p.share * p.k);
          expect(Math.min(...p.wedges)).toBeGreaterThanOrEqual(1);
        }
      }
    }
  });

  it("scores", () => {
    const p = createPies("a")[0]!;
    const r = scorePie(p, true, 1000, p.k, 0);
    expect(r.points).toBe(200 + 40 * p.k + 220);
    expect(scorePie(p, true, 1000, p.k + 3, 0).penalty).toBe(30);
    expect(scorePie(p, false, 1000, p.k, 0).points).toBe(0);
  });
});
