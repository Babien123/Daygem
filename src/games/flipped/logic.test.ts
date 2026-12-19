import { describe, expect, it } from "vitest";
import { createCards, POOL, ROUNDS, scoreCall, TURN_FROM } from "./logic";

describe("flipped", () => {
  it("twelve different shapes, six mirrored, first ones upright", () => {
    for (const seed of ["a", "b", "c", "2026-12-19", "daily:7"]) {
      const cs = createCards(seed);
      expect(cs).toHaveLength(ROUNDS);
      expect(new Set(cs.map((c) => c.country.name)).size).toBe(ROUNDS);
      expect(cs.filter((c) => c.mirrored)).toHaveLength(ROUNDS / 2);
      for (const c of cs.slice(0, TURN_FROM)) expect(c.rotate).toBe(0);
      for (const c of cs.slice(TURN_FROM)) expect(Math.abs(c.rotate)).toBeGreaterThanOrEqual(18);
      expect(createCards(seed).map((c) => c.country.name)).toEqual(cs.map((c) => c.country.name));
    }
  });
  it("leaves out near-symmetric shapes", () => {
    for (const n of ["Poland", "Mongolia", "Australia", "Libya"]) expect(POOL.find((c) => c.name === n)).toBeUndefined();
    for (const n of ["Italy", "Chile", "Norway"]) expect(POOL.find((c) => c.name === n)).toBeDefined();
  });
  it("scores", () => {
    const c = createCards("a")[0]!;
    expect(scoreCall(c, c.mirrored, 300, 0).points).toBe(200);
    expect(scoreCall(c, !c.mirrored, 300, 4).points).toBe(0);
    expect(scoreCall(c, null, 300, 4).points).toBe(0);
  });
});
