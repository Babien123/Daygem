import { describe, expect, it } from "vitest";
import { createRounds, scoreGuess, toKm, toSlider } from "./logic";

describe("ballpark", () => {
  it("builds six rounds in their distance bands", () => {
    for (const seed of ["a", "b", "c", "d", "2026-12-15"]) {
      const r = createRounds(seed);
      expect(r).toHaveLength(6);
      expect(r[0]!.km).toBeLessThan(1500);
      expect(r[5]!.km).toBeGreaterThan(12000);
    }
  });
  it("log slider round-trips", () => {
    expect(toKm(0)).toBeCloseTo(100);
    expect(toKm(1)).toBeCloseTo(20000);
    expect(toKm(toSlider(5432))).toBeCloseTo(5432);
  });
  it("scores", () => {
    expect(scoreGuess(1000, 1020).points).toBe(1000);
    expect(scoreGuess(1000, 2000).points).toBe(0);
    expect(scoreGuess(1000, 500).points).toBe(0);
    expect(scoreGuess(1000, 1100).points).toBeGreaterThan(scoreGuess(1000, 1300).points);
    expect(scoreGuess(1000, null).points).toBe(0);
  });
});
