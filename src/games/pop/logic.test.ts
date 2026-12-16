import { describe, expect, it } from "vitest";
import { createTargets, scoreHit, TARGETS } from "./logic";

describe("pop", () => {
  it("is seeded, stays on the board, and gets harder", () => {
    const t = createTargets("x");
    expect(t).toEqual(createTargets("x"));
    expect(t).toHaveLength(TARGETS);
    for (const g of t) {
      expect(g.x - g.r).toBeGreaterThan(0);
      expect(g.x + g.r).toBeLessThan(100);
    }
    expect(t[TARGETS - 1]!.r).toBeLessThan(t[0]!.r);
    expect(t[TARGETS - 1]!.lifeMs).toBeLessThan(t[0]!.lifeMs);
  });
  it("pays for speed and streaks", () => {
    const g = createTargets("x")[0]!;
    expect(scoreHit(g, 0, 0).points).toBe(200);
    expect(scoreHit(g, g.lifeMs, 0).points).toBe(50);
    expect(scoreHit(g, null, 3).points).toBe(0);
    expect(scoreHit(g, 0, 5).points).toBe(300);
  });
});
