import { describe, expect, it } from "vitest";
import { centsAt, createRounds, DIAL, ROUNDS, scoreAnswer, verdict } from "./logic";

describe("tune up", () => {
  it("starts out of tune, with the answer on the dial but never in the middle", () => {
    for (const seed of ["a", "b", "c", "daily:5"]) {
      const rounds = createRounds(seed);
      expect(rounds).toHaveLength(ROUNDS);
      for (const r of rounds) {
        expect(Math.abs(r.start)).toBeGreaterThanOrEqual(120);
        expect(Math.abs(r.start)).toBeLessThan(DIAL);
        expect(centsAt(r, -r.start)).toBe(0);
      }
      expect(rounds.slice(3).every((r) => r.wave === "triangle")).toBe(true);
    }
  });
  it("pays for accuracy, speed only when close", () => {
    expect(scoreAnswer(0, 5000, 0).points).toBe(400);
    expect(scoreAnswer(0, 5000, 3).points).toBe(520);
    expect(scoreAnswer(20, 5000, 0).speed).toBe(0);
    expect(scoreAnswer(-45, 5000, 0).points).toBe(0);
    expect(scoreAnswer(12, 30000, 0).accuracy).toBeGreaterThan(scoreAnswer(-30, 30000, 0).accuracy);
  });
  it("names the error", () => {
    expect(verdict(1)).toBe("Spot on");
    expect(verdict(-30)).toBe("A little flat");
    expect(verdict(90)).toBe("Sharp");
  });
});
