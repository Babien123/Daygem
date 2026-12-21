import { describe, expect, it } from "vitest";
import { createRounds, distTo, PERIOD, rings, ROUNDS, scoreMark, SPEED_UPS, VIEW_H, VIEW_W } from "./logic";

describe("ripple", () => {
  it("measures distance to windows", () => {
    expect(distTo({ kind: "circle", cx: 10, cy: 10, r: 5 }, 10, 25)).toBeCloseTo(10);
    expect(distTo({ kind: "rect", x: 10, y: 10, w: 10, h: 10 }, 15, 15)).toBe(0);
    expect(distTo({ kind: "rect", x: 10, y: 10, w: 10, h: 10 }, 23, 24)).toBeCloseTo(5);
  });

  it("keeps the stone hidden but within reach of every clear patch", () => {
    for (let s = 0; s < 80; s++) {
      const rs = createRounds(`r${s}`);
      expect(createRounds(`r${s}`)).toEqual(rs);
      expect(rs).toHaveLength(ROUNDS);
      for (const r of rs) {
        expect(r.x).toBeGreaterThan(5);
        expect(r.x).toBeLessThan(VIEW_W - 5);
        expect(r.y).toBeGreaterThan(5);
        expect(r.y).toBeLessThan(VIEW_H - 5);
        expect(r.windows.length).toBeGreaterThan(0);
        for (const w of r.windows) {
          const d = distTo(w, r.x, r.y);
          expect(d).toBeGreaterThanOrEqual(8);
          expect(d).toBeLessThan(50);
        }
      }
    }
  });

  it("spawns rings that spread at a steady speed", () => {
    expect(rings(-1)).toEqual([]);
    expect(rings(0)).toEqual([{ r: 0, age: 0 }]);
    const later = rings(PERIOD * 2 + 0.5);
    expect(later).toHaveLength(3);
    expect(later[2]!.r).toBeCloseTo((PERIOD * 2 + 0.5) * SPEED_UPS);
  });

  it("scores closeness and misses", () => {
    const r = createRounds("x")[0]!;
    expect(scoreMark(r, [r.x, r.y], 2000, 0).points).toBe(260);
    expect(scoreMark(r, [r.x + 8, r.y], 2000, 0).points).toBeLessThan(200);
    expect(scoreMark(r, [r.x + 30, r.y], 2000, 0).points).toBe(0);
    expect(scoreMark(r, null, 15000, 0).points).toBe(0);
  });
});
