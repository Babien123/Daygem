import { describe, expect, it } from "vitest";
import { createNumbers, diff, levelPoints, scoreAnswer, showMs, START_LENGTH } from "./logic";

describe("digits", () => {
  it("grows by one digit per level and is seeded", () => {
    const nums = createNumbers("x");
    expect(nums).toEqual(createNumbers("x"));
    nums.forEach((n, i) => {
      expect(n).toHaveLength(START_LENGTH + i);
      expect(n[0]).not.toBe("0");
      expect(/(\d)\1\1/.test(n)).toBe(false);
    });
  });

  it("shows longer numbers for longer", () => {
    expect(showMs(8)).toBeGreaterThan(showMs(4));
  });

  it("scores exact answers only, ignoring spaces", () => {
    expect(scoreAnswer("4821", "48 21").points).toBe(levelPoints(4));
    expect(scoreAnswer("4821", "4812").points).toBe(0);
    expect(diff("4821", "4811").map((d) => d.ok)).toEqual([true, true, false, true]);
  });
});
