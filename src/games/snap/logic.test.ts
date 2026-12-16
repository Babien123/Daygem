import { describe, expect, it } from "vitest";
import { createTargets, FH, FW, scoreHit, TARGETS, targetAt } from "./logic";

describe("snap", () => {
  it("lays out shrinking targets inside the field, the last ones drifting", () => {
    const t = createTargets("s");
    expect(t).toHaveLength(TARGETS);
    expect(createTargets("s")).toEqual(t);
    for (const x of t) {
      expect(x.x - x.r).toBeGreaterThan(0);
      expect(x.x + x.r).toBeLessThan(FW);
      expect(x.y + x.r).toBeLessThan(FH);
    }
    expect(t[TARGETS - 1]!.r).toBeLessThan(t[0]!.r);
    expect(t[0]!.vx).toBe(0);
    expect(Math.hypot(t[15]!.vx, t[15]!.vy)).toBeGreaterThan(5);
  });
  it("drifting targets stay inside the field", () => {
    const t = createTargets("d")[16]!;
    for (let ms = 0; ms < 5000; ms += 37) {
      const [x, y] = targetAt(t, ms);
      expect(x).toBeGreaterThanOrEqual(t.r - 1e-9);
      expect(x).toBeLessThanOrEqual(FW - t.r + 1e-9);
      expect(y).toBeGreaterThanOrEqual(t.r - 1e-9);
      expect(y).toBeLessThanOrEqual(FH - t.r + 1e-9);
    }
  });
  it("pays for speed and streaks", () => {
    expect(scoreHit(200, 0).points).toBe(150);
    expect(scoreHit(600, 0).points).toBeLessThan(150);
    expect(scoreHit(1300, 0).points).toBe(50);
    expect(scoreHit(200, 5).points).toBe(225);
    expect(scoreHit(null, 4).points).toBe(0);
  });
});
