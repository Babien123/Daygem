import { describe, expect, it } from "vitest";
import { createSignals, expectedLanes, scoreHit, SIGNALS } from "./logic";

describe("split", () => {
  it("starts calm, flips later, adds both-lane signals", () => {
    for (const seed of ["a", "b", "c", "d"]) {
      const s = createSignals(seed);
      expect(s).toHaveLength(SIGNALS);
      expect(s.slice(0, 8).every((x) => !x.mirror && x.side !== "both")).toBe(true);
      expect(s.some((x) => x.mirror)).toBe(true);
      expect(s.filter((x) => x.flip).length).toBeGreaterThanOrEqual(3);
      for (let i = 2; i < s.length; i++) {
        const [a, b, c] = [s[i - 2]!.side, s[i - 1]!.side, s[i]!.side];
        if (c !== "both") expect(a === b && b === c).toBe(false);
      }
    }
  });
  it("mirror swaps single lanes but not both", () => {
    const base = { index: 0, flip: false, gapMs: 500, windowMs: 1000 };
    expect(expectedLanes({ ...base, side: "left", mirror: false })).toEqual(["left"]);
    expect(expectedLanes({ ...base, side: "left", mirror: true })).toEqual(["right"]);
    expect(expectedLanes({ ...base, side: "both", mirror: true })).toEqual(["left", "right"]);
  });
  it("scores speed and combo, nothing for a miss", () => {
    expect(scoreHit("hit", 200, 0).points).toBe(60);
    expect(scoreHit("hit", 2000, 0).points).toBe(20);
    expect(scoreHit("hit", 200, 5).points).toBe(90);
    expect(scoreHit("miss", 200, 5).points).toBe(0);
  });
});
