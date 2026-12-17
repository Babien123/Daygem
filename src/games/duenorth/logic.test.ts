import { describe, expect, it } from "vitest";
import { createRounds, MIN_GAP, rightPairs, ROUNDS, scoreGuess, SPANS } from "./logic";

describe("due north", () => {
  it("six rounds of four cities, narrowing spans, clear gaps, no repeats", () => {
    for (const seed of ["a", "b", "c", "2026-12-17", "2027-02-02"]) {
      const rs = createRounds(seed);
      expect(rs).toHaveLength(ROUNDS);
      expect(new Set(rs.flatMap((r) => r.cities.map((c) => c.name))).size).toBe(ROUNDS * 4);
      rs.forEach((r, i) => {
        const lats = r.order.map((k) => r.cities[k]!.lat);
        for (let k = 1; k < 4; k++) expect(lats[k - 1]! - lats[k]!).toBeGreaterThanOrEqual(MIN_GAP);
        expect(lats[0]! - lats[3]!).toBeGreaterThanOrEqual(SPANS[i]![0]);
        expect(lats[0]! - lats[3]!).toBeLessThanOrEqual(SPANS[i]![1]);
      });
    }
  });
  it("counts right pairs and scores", () => {
    const r = createRounds("a")[0]!;
    expect(rightPairs(r, r.order)).toBe(6);
    expect(rightPairs(r, [...r.order].reverse())).toBe(0);
    expect(scoreGuess(r, r.order, 1000, 0).points).toBe(300 + 100 + 200);
    expect(scoreGuess(r, [...r.order].reverse(), 1000, 0).points).toBe(0);
    const swapped = [r.order[1]!, r.order[0]!, r.order[2]!, r.order[3]!];
    expect(scoreGuess(r, swapped, 1000, 4).points).toBe(250);
    expect(scoreGuess(r, null, 1000, 0).points).toBe(0);
  });
});
