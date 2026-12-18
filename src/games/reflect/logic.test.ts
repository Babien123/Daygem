import { describe, expect, it } from "vitest";
import { createRounds, PLANS, reflect, ROUNDS, scoreAnswer, sideOf } from "./logic";

describe("reflect", () => {
  it("reflects cells", () => {
    // 6 x 4 grid
    expect(reflect("v", 6, 4, 0)).toBe(5);
    expect(reflect("h", 6, 4, 0)).toBe(18);
    expect(reflect("p", 6, 4, 0)).toBe(23);
    expect(reflect("d", 5, 5, 5)).toBe(1); // (0,1) -> (1,0)
    expect(sideOf("d", 5, 5, 6)).toBe("axis");
    expect(sideOf("d", 5, 5, 5)).toBe("source");
    expect(sideOf("d", 5, 5, 1)).toBe("target");
  });
  it("rounds are well formed", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (let k = 0; k < 40; k++) {
        const rs = createRounds(`s${k}`, d);
        expect(rs).toHaveLength(ROUNDS);
        rs.forEach((r, i) => {
          expect(r.mirror).toBe(PLANS[d][i]!.mirror);
          expect(r.source).toHaveLength(r.cells);
          expect(new Set(r.target).size).toBe(r.cells);
          for (const c of r.source) expect(sideOf(r.mirror, r.cols, r.rows, c)).toBe("source");
          for (const c of r.target) expect(sideOf(r.mirror, r.cols, r.rows, c)).toBe("target");
          // reflecting twice gets the shape back
          expect(r.target.map((c) => reflect(r.mirror, r.cols, r.rows, c)).sort((a, b) => a - b)).toEqual(r.source);
        });
      }
  });
  it("scores", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.target, 100, 0).points).toBe(250);
    expect(scoreAnswer(r, r.target, 100, 5).points).toBe(375);
    const half = scoreAnswer(r, r.target.slice(1), r.ms, 0);
    expect(half.perfect).toBe(false);
    expect(half.points).toBe(Math.round((60 * (r.cells - 1)) / r.cells));
    expect(scoreAnswer(r, [], r.ms, 0).points).toBe(0);
  });
});
