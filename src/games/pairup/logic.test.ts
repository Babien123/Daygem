import { describe, expect, it } from "vitest";
import { createRounds, LEVELS, rotate, ROUNDS, scoreAnswer } from "./logic";

describe("pair up", () => {
  it("has exactly one identical pair per wall", () => {
    for (let s = 0; s < 80; s++) {
      const rs = createRounds(`p${s}`);
      expect(rs).toHaveLength(ROUNDS);
      rs.forEach((r, i) => {
        expect(r.tiles).toHaveLength(LEVELS[i]!.tiles);
        const keys = r.tiles.map((t) => t.join(""));
        const counts = new Map<string, number>();
        for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1);
        expect([...counts.values()].filter((c) => c > 1)).toEqual([2]);
        expect(keys[r.pair[0]]).toBe(keys[r.pair[1]]);
        expect(r.pair[0]).not.toBe(r.pair[1]);
      });
    }
  });
  it("rotates a quarter turn", () => {
    expect(rotate([1, 2, 3, 4], 2)).toEqual([3, 1, 4, 2]);
    expect(rotate(rotate(rotate(rotate([1, 2, 3, 4, 5, 6, 7, 8, 9], 3), 3), 3), 3)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
  it("is deterministic and scores clean, fast pairs best", () => {
    expect(createRounds("x")).toEqual(createRounds("x"));
    expect(scoreAnswer(true, 2000, 0, 0).points).toBeGreaterThan(scoreAnswer(true, 2000, 1, 0).points);
    expect(scoreAnswer(true, 2000, 0, 3).points).toBeGreaterThan(scoreAnswer(true, 2000, 0, 0).points);
    expect(scoreAnswer(false, 2000, 0, 3).points).toBe(0);
  });
});
