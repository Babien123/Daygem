import { describe, expect, it } from "vitest";
import { createRounds, ROUNDS, scoreScale, verdict } from "./logic";

describe("true scale", () => {
  it("makes varied, fair rounds", () => {
    expect(createRounds("x")).toEqual(createRounds("x"));
    for (let s = 0; s < 200; s++) {
      const rounds = createRounds(`s${s}`);
      expect(rounds).toHaveLength(ROUNDS);
      for (const r of rounds) {
        expect(r.min).toBeLessThan(1);
        expect(r.max).toBeGreaterThan(1);
        expect(r.start).toBeGreaterThanOrEqual(r.min * 0.99);
        expect(r.start).toBeLessThanOrEqual(r.max * 1.01);
        expect(Math.abs(Math.log(r.start))).toBeGreaterThan(Math.log(1.25));
      }
    }
  });

  it("scores area accuracy", () => {
    expect(scoreScale(1).points).toBe(1000);
    expect(scoreScale(Math.sqrt(1.02)).points).toBe(1000);
    expect(scoreScale(Math.sqrt(0.9)).points).toBeGreaterThan(780);
    expect(scoreScale(Math.sqrt(0.75)).points).toBeLessThan(560);
    expect(scoreScale(Math.sqrt(1.7)).points).toBe(0);
    expect(scoreScale(null).points).toBe(0);
  });

  it("says how far off in plain words", () => {
    expect(verdict(-0.12)).toBe("12% too small");
    expect(verdict(0.3)).toBe("30% too big");
    expect(verdict(0.01)).toBe("Spot on");
  });
});
