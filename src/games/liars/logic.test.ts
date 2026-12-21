import { describe, expect, it } from "vitest";
import { CAST_BY, consistentSplits, createCases, NAMES, scoreCase, type Statement, statementText, truth } from "./logic";

const st = (kind: Statement["kind"], s: number, who: number[], k = 0): Statement => ({ kind, s, who, k });

describe("liars", () => {
  it("evaluates statements", () => {
    // Bitmask: bit i set = person i honest. 0b011: 0 and 1 honest, 2 lies.
    const m = 0b011;
    expect(truth(st("liar", 0, [2]), m, 3)).toBe(true);
    expect(truth(st("honest", 0, [2]), m, 3)).toBe(false);
    expect(truth(st("same", 2, [0, 1]), m, 3)).toBe(true);
    expect(truth(st("differ", 2, [0, 1]), m, 3)).toBe(false);
    expect(truth(st("count", 0, [], 1), m, 3)).toBe(true);
    expect(truth(st("meToo", 2, [0]), m, 3)).toBe(false);
    expect(truth(st("orMe", 2, [0]), m, 3)).toBe(true);
    expect(truth(st("wouldSay", 2, [0]), m, 3)).toBe(true);
    expect(truth(st("moreLiars", 0, []), m, 3)).toBe(false);
  });
  it("finds every split that fits", () => {
    // A: "B is a liar." B: "A and C are both liars." C: "A tells the truth." Two answers fit (A+C or B alone),
    // so the generator would throw this one away.
    const says = [st("liar", 0, [1]), st("bothLiars", 1, [0, 2]), st("honest", 2, [0])];
    expect(consistentSplits(3, says)).toEqual([0b010, 0b101]);
    // Swap C's line for "Exactly one of A and B is lying" and only A+C is left.
    expect(consistentSplits(3, [says[0]!, says[1]!, st("differ", 2, [0, 1])])).toEqual([0b101]);
  });
  it("makes cases with exactly one answer, where every statement matters", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "c", "daily:2", "2026-12-19"]) {
        const cases = createCases(seed, d);
        expect(cases.map((c) => c.cast.length)).toEqual(CAST_BY[d]);
        for (const c of cases) {
          const n = c.cast.length;
          const fits = consistentSplits(n, c.says);
          expect(fits).toHaveLength(1);
          expect(c.honest).toEqual(Array.from({ length: n }, (_, i) => !!((fits[0]! >> i) & 1)));
          expect(c.honest.some(Boolean) && c.honest.some((h) => !h)).toBe(true);
          c.says.forEach((s, i) => {
            expect(s.s).toBe(i);
            expect(s.who).not.toContain(i);
            expect(statementText(c, s)).not.toMatch(/undefined/);
          });
          expect(new Set(c.cast).size).toBe(n);
          c.cast.forEach((x) => expect(NAMES[x]).toBeTruthy());
        }
      }
  });
  it("scores, charging for wrong verdicts", () => {
    const c = createCases("a")[0]!;
    expect(scoreCase(c, true, 10_000, 1).points).toBe(scoreCase(c, true, 10_000, 0).points - 80);
    expect(scoreCase(c, false, 10_000, 0).points).toBe(0);
  });
});
