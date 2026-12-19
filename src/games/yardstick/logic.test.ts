import { describe, expect, it } from "vitest";
import { createRounds, ROUNDS, scoreDraw, target, VIEW_H, VIEW_W } from "./logic";

describe("yardstick", () => {
  it("deals eight layouts where the answer fits on the rail", () => {
    for (let s = 0; s < 60; s++) {
      const r = createRounds(`y${s}`);
      expect(createRounds(`y${s}`)).toEqual(r);
      expect(r).toHaveLength(ROUNDS);
      for (const x of r) {
        expect(x.maxLen).toBeGreaterThan(target(x) * 1.2);
        const ex = x.px + Math.cos(x.dir) * x.maxLen;
        const ey = x.py + Math.sin(x.dir) * x.maxLen;
        for (const [px, py] of [[x.ax, x.ay], [x.bx, x.by], [x.px, x.py], [ex, ey]] as const) {
          expect(px).toBeGreaterThanOrEqual(0);
          expect(px).toBeLessThanOrEqual(VIEW_W);
          expect(py).toBeGreaterThanOrEqual(0);
          expect(py).toBeLessThanOrEqual(VIEW_H);
        }
        expect(Math.hypot(x.bx - x.ax, x.by - x.ay)).toBeCloseTo(x.len, 1);
      }
    }
  });
  it("scores % off the target length", () => {
    const r = createRounds("z")[2]!;
    expect(r.mult).toBe(2);
    expect(scoreDraw(r, target(r), 2000, 0).accuracy).toBe(200);
    expect(scoreDraw(r, target(r) * 1.1, 2000, 0).signed).toBeCloseTo(10, 0);
    expect(scoreDraw(r, target(r) * 0.7, 2000, 0).points).toBe(0);
    expect(scoreDraw(r, 0, 0, 0).points).toBe(0);
  });
});
