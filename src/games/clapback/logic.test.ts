import { describe, expect, it } from "vitest";
import { createPatterns, ROUNDS, scoreTake, stepMs } from "./logic";

describe("clapback", () => {
  it("writes patterns that start on beat one and get harder", () => {
    for (let s = 0; s < 30; s++) {
      const p = createPatterns(`c${s}`);
      expect(createPatterns(`c${s}`)).toEqual(p);
      expect(p).toHaveLength(ROUNDS);
      for (const x of p) {
        expect(x.hits[0]).toBe(0);
        expect(new Set(x.hits).size).toBe(x.hits.length);
        expect(Math.max(...x.hits)).toBeLessThan(x.steps);
      }
      expect(p[0]!.steps).toBe(8);
      expect(p[5]!.sub).toBe(4);
      expect(p[5]!.hits.length).toBeGreaterThan(p[0]!.hits.length);
    }
  });
  it("scores timing and punishes extra taps", () => {
    const exp = [0, 300, 600, 1200];
    expect(scoreTake(exp, [0, 300, 600, 1200], 300).points).toBe(400);
    expect(scoreTake(exp, [10, 310, 590, 1180], 300).points).toBe(400);
    const sloppy = scoreTake(exp, [80, 300, 600, 1200], 300);
    expect(sloppy.points).toBeLessThan(400);
    expect(sloppy.points).toBeGreaterThan(300);
    const extra = scoreTake(exp, [0, 300, 450, 600, 1200], 300);
    expect(extra.extra).toBe(1);
    expect(extra.points).toBe(370);
    expect(scoreTake(exp, [], 300).points).toBe(0);
    expect(stepMs({ bpm: 100, sub: 2, steps: 8, hits: [0] })).toBe(300);
  });
});
