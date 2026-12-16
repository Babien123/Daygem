import { describe, expect, it } from "vitest";
import { COUNTRIES, createChain, formatPop, scoreStep } from "./logic";

describe("more or less", () => {
  it("builds a deterministic chain with no repeats and no ties", () => {
    for (const seed of ["a", "b", "2026-12-15"]) {
      const c = createChain(seed);
      expect(c).toEqual(createChain(seed));
      expect(new Set(c.map((x) => x.code)).size).toBe(c.length);
      for (let i = 1; i < c.length; i++) expect(c[i]!.pop).not.toBe(c[i - 1]!.pop);
    }
  });
  it("has sane data", () => {
    expect(COUNTRIES.length).toBeGreaterThan(100);
    expect(COUNTRIES.find((c) => c.name === "Sweden")!.pop).toBeGreaterThan(9e6);
  });
  it("scores and formats", () => {
    const [a, b] = [COUNTRIES[0]!, COUNTRIES[1]!];
    expect(scoreStep(a, b, "fewer", 0).points).toBe(100);
    expect(scoreStep(a, b, "more", 0).points).toBe(0);
    expect(scoreStep(a, b, null, 0).correct).toBe(false);
    expect(formatPop(10_353_442)).toBe("10 million");
    expect(formatPop(1_402_112_000)).toBe("1.40 billion");
  });
});
