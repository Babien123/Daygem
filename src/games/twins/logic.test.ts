import { describe, expect, it } from "vitest";
import { createFlips, FLIPS, INKS, scoreCall, SHAPES } from "./logic";

describe("twins", () => {
  it("is deterministic with well spaced matches and cards that always change", () => {
    expect(createFlips("a")).toEqual(createFlips("a"));
    for (let s = 0; s < 300; s++) {
      const flips = createFlips(`s${s}`);
      expect(flips).toHaveLength(FLIPS);
      let since = 0;
      let matches = 0;
      flips.forEach((f, i) => {
        expect(f.left.shape).toBeLessThan(SHAPES.length);
        expect(f.right.ink).toBeLessThan(INKS.length);
        expect(f.match).toBe(f.left.shape === f.right.shape && f.left.ink === f.right.ink);
        if (f.match) {
          expect(since).toBeGreaterThanOrEqual(1);
          since = 0;
          matches++;
        } else since++;
        expect(since).toBeLessThanOrEqual(6);
        if (f.lure) expect(f.left.shape === f.right.shape || f.left.ink === f.right.ink).toBe(true);
        const prev = flips[i - 1];
        if (prev) {
          expect(prev.left).not.toEqual(f.left);
          expect(prev.right).not.toEqual(f.right);
        }
      });
      expect(matches).toBeGreaterThanOrEqual(9);
      expect(matches).toBeLessThanOrEqual(24);
    }
  });

  it("scores fast twins high, penalises false taps", () => {
    expect(scoreCall("hit", 230, 0).points).toBe(110);
    expect(scoreCall("hit", 230, 5).points).toBe(165);
    expect(scoreCall("hit", 1200, 0).points).toBe(40);
    expect(scoreCall("false", 0, 3).points).toBe(-30);
    expect(scoreCall("miss", 0, 3).points).toBe(0);
  });
});
