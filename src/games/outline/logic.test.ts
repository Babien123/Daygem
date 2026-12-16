import { describe, expect, it } from "vitest";
import { createRounds, scoreAnswer } from "./logic";

describe("outline", () => {
  it("eight rounds, four distinct options including the answer, no repeats", () => {
    for (const seed of ["a", "b", "c", "2026-12-15"]) {
      const rs = createRounds(seed);
      expect(rs).toHaveLength(8);
      expect(new Set(rs.map((r) => r.country.name)).size).toBe(8);
      for (const r of rs) {
        expect(new Set(r.options.map((o) => o.name)).size).toBe(4);
        expect(r.options).toContain(r.country);
      }
    }
  });
  it("scores", () => {
    const r = createRounds("a")[0]!;
    expect(scoreAnswer(r, r.country.name, 500, 0).points).toBe(300);
    expect(scoreAnswer(r, null, 500, 0).points).toBe(0);
  });
});
