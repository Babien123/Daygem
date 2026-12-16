import { describe, expect, it } from "vitest";
import { countFor, createPatterns, gridFor, scoreLevel } from "./logic";

describe("afterimage", () => {
  it("grows the grid and the pattern", () => {
    expect(gridFor(1)).toBe(3);
    expect(gridFor(20)).toBe(7);
    const [first] = createPatterns("s") as [ReturnType<typeof createPatterns>[0]];
    expect(first[0]!.tiles).toHaveLength(3);
    for (const p of first) {
      expect(new Set(p.tiles).size).toBe(p.tiles.length);
      expect(Math.max(...p.tiles)).toBeLessThan(p.size * p.size);
      expect(p.tiles.length).toBeLessThanOrEqual(countFor(p.level));
    }
    expect(createPatterns("s")).toEqual(createPatterns("s"));
  });
  it("scores clean levels higher", () => {
    const p = createPatterns("s")[0]![4]!;
    expect(scoreLevel(p, 0, true).points).toBeGreaterThan(scoreLevel(p, 2, true).points);
    expect(scoreLevel(p, 3, false).points).toBe(0);
  });
});
