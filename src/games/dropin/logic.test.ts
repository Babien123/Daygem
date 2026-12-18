import { describe, expect, it } from "vitest";
import { createRounds, kmOff, PIECES, ROUNDS, scoreDrop } from "./logic";

describe("dropin", () => {
  it("seven different countries, biggest first, the answer inside the view and away from the start", () => {
    for (const seed of ["a", "b", "c", "d", "2026-12-19", "daily:5"]) {
      const rs = createRounds(seed);
      expect(rs).toHaveLength(ROUNDS);
      expect(new Set(rs.map((r) => r.piece.name)).size).toBe(ROUNDS);
      expect(rs[0]!.piece.area).toBeGreaterThan(rs[ROUNDS - 1]!.piece.area);
      for (const r of rs) {
        const [x, y, w, h] = r.view;
        const [cx, cy] = r.piece.c;
        expect(cx).toBeGreaterThan(x);
        expect(cx).toBeLessThan(x + w);
        expect(cy).toBeGreaterThan(y);
        expect(cy).toBeLessThan(y + h);
        expect(Math.hypot(r.start[0] - cx, r.start[1] - cy)).toBeGreaterThan(w * 0.2);
      }
    }
  });
  it("no islands", () => {
    for (const n of ["Japan", "Madagascar", "Australia", "United Kingdom", "Cuba"]) expect(PIECES.find((p) => p.name === n)).toBeUndefined();
  });
  it("scores: right on is 800, an unmoved piece is 0", () => {
    const r = createRounds("a")[0]!;
    expect(kmOff(r.piece, r.piece.c)).toBeLessThan(1);
    expect(scoreDrop(r, r.piece.c, true, 1000, 0).points).toBe(800);
    expect(scoreDrop(r, r.piece.c, true, 1000, 2).points).toBe(960);
    expect(scoreDrop(r, r.start, false, 1000, 2).points).toBe(0);
  });
});
