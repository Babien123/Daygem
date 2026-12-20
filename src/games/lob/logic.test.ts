import { describe, expect, it } from "vitest";
import { createRounds, G, groundAt, landing, posAt, ROUNDS, scoreMark, VIEW_H, VIEW_W } from "./logic";

describe("lob", () => {
  it("lands on the ground where the physics says", () => {
    // From height h at speed (vx, vy) onto flat ground: t = (vy + sqrt(vy^2 + 2 G h)) / G
    const r = { x0: 10, y0: 60, vx: 40, vy: 50, ax: 0, groundY: 80, slope: 0 };
    const t = landing(r);
    expect(t).toBeCloseTo((50 + Math.sqrt(50 * 50 + 2 * G * 20)) / G, 4);
    expect(posAt(r, t)[1]).toBeCloseTo(80, 3);
  });

  it("deals eight fair throws, deterministically", () => {
    for (let s = 0; s < 80; s++) {
      const rs = createRounds(`l${s}`);
      expect(createRounds(`l${s}`)).toEqual(rs);
      expect(rs).toHaveLength(ROUNDS);
      for (const r of rs) {
        expect(r.landX).toBeGreaterThan(r.x0 + 40);
        expect(r.landX).toBeLessThan(VIEW_W - 5);
        expect(r.landY).toBeLessThan(VIEW_H);
        expect(Math.abs(r.landY - groundAt(r, r.landX))).toBeLessThan(0.2);
        // The apex stays on the board.
        expect(r.y0 - (r.vy * r.vy) / (2 * G)).toBeGreaterThan(5);
        expect(r.shown).toBeGreaterThan(0.3);
        expect(r.shown).toBeLessThan(0.7);
      }
      expect(rs.some((r) => r.ax !== 0)).toBe(true);
      expect(rs.some((r) => r.slope !== 0)).toBe(true);
    }
  });

  it("scores closeness and misses", () => {
    const r = createRounds("x")[0]!;
    expect(scoreMark(r, r.landX, 800, 0).points).toBe(260);
    expect(scoreMark(r, r.landX + 6, 800, 0).points).toBeLessThan(200);
    expect(scoreMark(r, r.landX - 25, 800, 0).points).toBe(0);
    expect(scoreMark(r, r.landX - 4, 800, 0).signed).toBe(-4);
    expect(scoreMark(r, null, 9000, 1).points).toBe(0);
  });
});
