import { describe, expect, it } from "vitest";
import { barBalance, barTilt, createRounds, hang, inside, polyArea, polyCentroid, ROUNDS, scoreMark, VIEW_H, VIEW_W } from "./logic";

describe("fulcrum", () => {
  it("finds the centroid of known shapes", () => {
    expect(polyCentroid([[0, 0], [10, 0], [10, 10], [0, 10]])).toEqual([5, 5]);
    const [x, y] = polyCentroid([[0, 0], [9, 0], [0, 6]]);
    expect(x).toBeCloseTo(3);
    expect(y).toBeCloseTo(2);
    // An L made of a 10x2 and a 2x8 block: (10*2*(5,1) + 2*8*(1,6)) / 36
    const [lx, ly] = polyCentroid([[0, 0], [10, 0], [10, 2], [2, 2], [2, 10], [0, 10]]);
    expect(lx).toBeCloseTo((20 * 5 + 16 * 1) / 36);
    expect(ly).toBeCloseTo((20 * 1 + 16 * 6) / 36);
    expect(barBalance([{ x: 10, r: 1 }, { x: 40, r: 2 }])).toBeCloseTo((10 + 40 * 4) / 5);
  });

  it("deals ten fair rounds on the board, deterministically", () => {
    let outside = 0;
    for (let s = 0; s < 60; s++) {
      const rs = createRounds(`f${s}`);
      expect(createRounds(`f${s}`)).toEqual(rs);
      expect(rs).toHaveLength(ROUNDS);
      for (const r of rs) {
        if (r.type === "bar") {
          expect(r.balance).toBeGreaterThan(20);
          expect(r.balance).toBeLessThan(100);
          expect(Math.abs(r.balance - VIEW_W / 2)).toBeGreaterThan(3);
          continue;
        }
        expect(Math.abs(polyArea(r.poly))).toBeGreaterThan(600);
        for (const [x, y] of r.poly) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(VIEW_W);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(VIEW_H);
        }
        if (!inside(r.poly, r.centroid[0], r.centroid[1])) outside++;
        if (r.kind === "crescent" || r.kind === "horseshoe") expect(inside(r.poly, r.centroid[0], r.centroid[1])).toBe(false);
      }
    }
    expect(outside).toBeGreaterThan(60);
  });

  it("hangs the shape with its balance point straight under the pin", () => {
    const r = createRounds("hang").find((x) => x.type === "shape")!;
    if (r.type !== "shape") throw new Error();
    for (const [px, py] of [[20, 20], [100, 80], [r.centroid[0] + 10, r.centroid[1]]] as const) {
      const h = hang(r.poly, r.centroid, px, py);
      const th = (h.deg * Math.PI) / 180;
      const vx = r.centroid[0] - px;
      const vy = r.centroid[1] - py;
      const rx = vx * Math.cos(th) - vy * Math.sin(th);
      const ry = vx * Math.sin(th) + vy * Math.cos(th);
      expect(rx).toBeCloseTo(0, 5);
      expect(ry).toBeGreaterThan(0);
      expect(h.scale).toBeGreaterThan(0.3);
      expect(h.scale).toBeLessThanOrEqual(1);
    }
    expect(hang(r.poly, r.centroid, r.centroid[0], r.centroid[1]).deg).toBe(0);
    expect(barTilt(60, 50)).toBeGreaterThan(0);
    expect(barTilt(60, 60)).toBe(0);
  });

  it("scores closeness, speed and misses", () => {
    const rs = createRounds("score");
    const bar = rs[0]!;
    const shape = rs[1]!;
    if (bar.type !== "bar" || shape.type !== "shape") throw new Error();
    expect(scoreMark(bar, [bar.balance, 62], 1000, 0).points).toBe(260);
    expect(scoreMark(bar, [bar.balance + 5, 62], 1000, 0).points).toBeLessThan(200);
    expect(scoreMark(bar, [bar.balance + 30, 62], 1000, 0).points).toBe(0);
    expect(scoreMark(shape, shape.centroid, 1000, 2).points).toBe(Math.round(260 * 1.2));
    expect(scoreMark(shape, [shape.centroid[0] + 40, shape.centroid[1]], 1000, 0).points).toBe(0);
    expect(scoreMark(shape, null, 12000, 3).points).toBe(0);
  });
});
