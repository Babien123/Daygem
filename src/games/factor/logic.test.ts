import { describe, expect, it } from "vitest";
import { createTargets, PRIMES_BY, scoreCrack } from "./logic";

describe("factor", () => {
  it("makes composite numbers whose factors multiply back and use the allowed primes", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (const seed of ["a", "b", "daily:1", "daily:2"]) {
        const ts = createTargets(seed, d);
        expect(ts).toHaveLength(60);
        for (let i = 1; i < ts.length; i++) expect(ts.slice(Math.max(0, i - 12), i).map((x) => x.n)).not.toContain(ts[i]!.n);
        for (const t of ts) expect(t.n).toBeLessThanOrEqual({ easy: 400, normal: 1200, hard: 4000 }[d]);
        for (const t of ts) {
          expect(t.factors.length).toBeGreaterThanOrEqual(2);
          expect(t.factors.reduce((a, b) => a * b, 1)).toBe(t.n);
          for (const f of t.factors) expect(PRIMES_BY[d]).toContain(f);
          expect([...t.factors].sort((a, b) => a - b)).toEqual(t.factors);
        }
      }
    }
  });
  it("gets harder as the run goes on", () => {
    const ts = createTargets("ramp", "normal");
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(avg(ts.slice(0, 4).map((t) => t.factors.length))).toBeLessThan(avg(ts.slice(16, 24).map((t) => t.factors.length)));
  });
  it("is deterministic", () => {
    expect(createTargets("x", "hard")).toEqual(createTargets("x", "hard"));
  });
  it("pays per prime, speed and combo only when clean", () => {
    const t = { n: 84, factors: [2, 2, 3, 7] };
    const fast = scoreCrack(t, 500, 0, 0);
    expect(fast.points).toBe(130 + 60);
    expect(scoreCrack(t, 500, 0, 5).points).toBe(Math.round(190 * 1.5));
    const messy = scoreCrack(t, 500, 1, 5);
    expect(messy.points).toBe(130);
    expect(messy.quality).toBeLessThan(1);
  });
});
