import { describe, expect, it } from "vitest";
import { BANDS, createRounds, km, ROUNDS, scoreAnswer } from "./logic";

describe("nearer", () => {
  it("ten rounds that get closer, three countries each, true answer", () => {
    for (const seed of ["a", "b", "c", "2026-12-17", "2027-01-01"]) {
      const rs = createRounds(seed);
      expect(rs).toHaveLength(ROUNDS);
      rs.forEach((r, i) => {
        expect(new Set([r.from.country, r.options[0].country, r.options[1].country]).size).toBe(3);
        const [a, b] = [km(r.from, r.options[0]), km(r.from, r.options[1])];
        expect(r.answer).toBe(a < b ? 0 : 1);
        const ratio = Math.max(a, b) / Math.min(a, b);
        expect(ratio).toBeGreaterThanOrEqual(BANDS[i]![0]);
        expect(ratio).toBeLessThanOrEqual(BANDS[i]![1]);
      });
      expect(new Set(rs.map((r) => r.from.name)).size).toBe(ROUNDS);
    }
  });
  it("London to Paris is about 344 km", () => {
    const r = createRounds("a")[0]!;
    const london = { ...r.from, lat: 51.507, lon: -0.128 };
    const paris = { ...r.from, lat: 48.857, lon: 2.352 };
    expect(km(london, paris)).toBeGreaterThan(330);
    expect(km(london, paris)).toBeLessThan(360);
  });
  it("scores", () => {
    const r = createRounds("a")[0]!;
    expect(scoreAnswer(r, r.answer, 300, 0).points).toBe(250);
    expect(scoreAnswer(r, r.answer === 0 ? 1 : 0, 300, 3).points).toBe(0);
    expect(scoreAnswer(r, r.answer, 300, 5).points).toBe(375);
  });
});
