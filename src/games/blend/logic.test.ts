import { describe, expect, it } from "vitest";
import { createRounds, exactShare, ROUNDS, scoreGuess, sortedLayout } from "./logic";

describe("blend", () => {
  it("deals fields with the stated share and no overlapping dots", () => {
    for (let s = 0; s < 30; s++) {
      const r = createRounds(`b${s}`);
      expect(createRounds(`b${s}`)).toEqual(r);
      expect(r).toHaveLength(ROUNDS);
      for (const x of r) {
        expect(x.dots.filter((d) => d.c === "violet")).toHaveLength(x.violet);
        expect(Math.abs(exactShare(x) - 50)).toBeGreaterThan(0.4);
        if (x.colours === 3) expect(x.dots.some((d) => d.c === "teal")).toBe(true);
        for (let i = 0; i < x.dots.length; i += 7)
          for (let j = i + 1; j < x.dots.length; j++) {
            const a = x.dots[i]!;
            const b = x.dots[j]!;
            if (x.violetScale === 1) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 0.01);
          }
        expect(sortedLayout(x)).toHaveLength(x.dots.length);
      }
    }
  });
  it("scores percentage points off", () => {
    const r = createRounds("g")[0]!;
    const t = Math.round(exactShare(r));
    expect(scoreGuess(r, t, 500, 0).tier).toBe("perfect");
    expect(scoreGuess(r, t + 10, 500, 0).points).toBeLessThan(scoreGuess(r, t + 4, 500, 0).points);
    expect(scoreGuess(r, t + 30, 500, 0).points).toBe(0);
  });
});
