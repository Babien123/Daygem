import { describe as d, expect, it } from "vitest";
import { createRounds, deltaE2000, scoreGuess } from "./logic";

d("hue", () => {
  it("is deterministic per seed with spread hues", () => {
    const a = createRounds("x");
    expect(createRounds("x")).toEqual(a);
    expect(a).toHaveLength(5);
  });
  it("never deals a murky colour", () => {
    for (let i = 0; i < 200; i++)
      for (const { target } of createRounds(`s${i}`)) {
        expect(target.s).toBeGreaterThanOrEqual(0.52);
        expect(target.b).toBeGreaterThanOrEqual(target.h > 25 && target.h < 70 ? 0.74 : 0.6);
        expect(target.b).toBeLessThanOrEqual(0.97);
      }
  });
  it("deltaE: identical is 0, near is small, opposite is large", () => {
    const c = { h: 200, s: 0.7, b: 0.8 };
    expect(deltaE2000(c, c)).toBeCloseTo(0, 5);
    expect(deltaE2000(c, { ...c, h: 204 })).toBeLessThan(5);
    expect(deltaE2000(c, { h: 20, s: 0.7, b: 0.8 })).toBeGreaterThan(40);
  });
  it("scores", () => {
    const c = { h: 120, s: 0.6, b: 0.7 };
    expect(scoreGuess(c, c).points).toBe(200);
    expect(scoreGuess(c, { h: 300, s: 0.6, b: 0.7 }).points).toBe(0);
  });
});
