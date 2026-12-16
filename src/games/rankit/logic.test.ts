import { describe, expect, it } from "vitest";
import { createRounds, scoreOrder } from "./logic";

describe("rank it", () => {
  it("five rounds of five, alternating metrics, no repeats, never pre-sorted", () => {
    for (const seed of ["a", "b", "2026-12-15"]) {
      const rs = createRounds(seed);
      expect(rs.map((r) => r.metric)).toEqual(["population", "area", "population", "area", "population"]);
      const names = rs.flatMap((r) => r.items.map((i) => i.name));
      expect(new Set(names).size).toBe(25);
      for (const r of rs) expect(scoreOrder(r.items).perfect).toBe(false);
    }
  });
  it("scores pairs", () => {
    const sorted = [5, 4, 3, 2, 1].map((v) => ({ name: String(v), value: v }));
    expect(scoreOrder(sorted).points).toBe(300);
    expect(scoreOrder([...sorted].reverse()).points).toBe(0);
  });
});
