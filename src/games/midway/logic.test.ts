import { describe, expect, it } from "vitest";
import { createRounds, lengths, nearest, pointAt, ROUNDS, scoreMark, VIEW_H, VIEW_W } from "./logic";

describe("midway", () => {
  it("deals ten paths inside the board, deterministically", () => {
    for (let s = 0; s < 40; s++) {
      const r = createRounds(`m${s}`);
      expect(createRounds(`m${s}`)).toEqual(r);
      expect(r).toHaveLength(ROUNDS);
      for (const x of r) {
        expect(x.frac).toBeGreaterThan(0.05);
        expect(x.frac).toBeLessThan(0.95);
        for (const [px, py] of x.pts) {
          expect(px).toBeGreaterThanOrEqual(0);
          expect(px).toBeLessThanOrEqual(VIEW_W);
          expect(py).toBeGreaterThanOrEqual(0);
          expect(py).toBeLessThanOrEqual(VIEW_H);
        }
        expect(lengths(x.pts).at(-1)!).toBeGreaterThan(40);
      }
    }
  });
  it("finds the share along the path of a point on it", () => {
    for (const x of createRounds("near")) {
      const [px, py] = pointAt(x.pts, x.frac);
      expect(nearest(x.pts, px, py).frac).toBeCloseTo(x.frac, 3);
    }
  });
  it("scores closeness, speed and misses", () => {
    const r = createRounds("s")[0]!;
    expect(scoreMark(r, r.frac, 900, 0).points).toBe(260);
    expect(scoreMark(r, r.frac + 0.05, 900, 0).points).toBeLessThan(200);
    expect(scoreMark(r, r.frac + 0.2, 900, 0).points).toBe(0);
    expect(scoreMark(r, null, 10000, 2).points).toBe(0);
  });
});
