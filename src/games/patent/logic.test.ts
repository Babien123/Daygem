import { describe, expect, it } from "vitest";
import { ITEMS } from "./data";
import { createRounds, MAX_YEAR, MIN_YEAR, ROUNDS, scoreGuess, tolerance, toSlider, toYear } from "./logic";

describe("patent", () => {
  it("data is clean", () => {
    expect(ITEMS.length).toBeGreaterThanOrEqual(120);
    expect(new Set(ITEMS.map((i) => i[0])).size).toBe(ITEMS.length);
    for (const [name, year, marks] of ITEMS) {
      expect(Number.isInteger(year), name).toBe(true);
      expect(year).toBeGreaterThanOrEqual(MIN_YEAR);
      expect(year).toBeLessThanOrEqual(MAX_YEAR);
      expect(marks.length).toBeGreaterThan(8);
    }
  });
  it("timeline maps both ways", () => {
    expect(toYear(0)).toBe(MIN_YEAR);
    expect(toYear(1)).toBe(MAX_YEAR);
    for (const y of [1500, 1650, 1800, 1900, 1969, 2020]) expect(toYear(toSlider(y))).toBe(y);
    expect(toSlider(1900)).toBeGreaterThan(0.4);
    expect(toSlider(1900)).toBeLessThan(0.55);
  });
  it("rounds are spread over the eras", () => {
    for (let s = 0; s < 300; s++) {
      const r = createRounds(`s${s}`);
      expect(r).toHaveLength(ROUNDS);
      expect(new Set(r.map((x) => x.year)).size).toBe(ROUNDS);
      expect(r.filter((x) => x.year < 1800).length).toBe(2);
      expect(r.filter((x) => x.year >= 1990).length).toBe(2);
    }
  });
  it("scores by distance, fairer for older dates", () => {
    const r = { index: 0, name: "x", year: 1969, marks: "", tier: 1 as const };
    expect(scoreGuess(r, 1969, 30_000, 0).points).toBe(400);
    expect(scoreGuess(r, 1969, 1000, 0).points).toBe(450);
    expect(scoreGuess(r, 1990, 1000, 0).points).toBe(0);
    expect(scoreGuess(r, null, 1000, 0).points).toBe(0);
    const old = { ...r, year: 1600 };
    expect(scoreGuess(old, 1620, 30_000, 0).points).toBeGreaterThan(scoreGuess(r, 1989, 30_000, 0).points);
    expect(tolerance(1600)).toBeGreaterThan(tolerance(1990));
  });
});
