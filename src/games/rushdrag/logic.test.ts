import { describe, expect, it } from "vitest";
import { BEATS, basePoints, beatTimes, createRounds, MIN_CHANGE, nextChange, ROUNDS, scoreAnswer, tempoCurve } from "./logic";

describe("rushdrag", () => {
  it("deals a balanced, seeded deck", () => {
    for (let s = 0; s < 40; s++) {
      const rs = createRounds(`r${s}`);
      expect(createRounds(`r${s}`)).toEqual(rs);
      expect(rs).toHaveLength(ROUNDS);
      for (const d of ["rush", "steady", "drag"]) expect(rs.filter((r) => r.dir === d)).toHaveLength(5);
    }
  });
  it("glides the tempo the right way", () => {
    const up = tempoCurve(100, "rush", 10);
    expect(up).toHaveLength(BEATS);
    expect(up[0]).toBe(100);
    expect(up[3]).toBe(100);
    expect(up[BEATS - 1]).toBeCloseTo(110);
    expect(tempoCurve(100, "drag", 10)[BEATS - 1]).toBeCloseTo(90);
    expect(new Set(tempoCurve(100, "steady", 10)).size).toBe(1);
    const { beats, end } = beatTimes(tempoCurve(120, "steady", 5));
    expect(beats[1]).toBe(500);
    expect(end).toBe(500 * BEATS);
  });
  it("walks a staircase and pays more for subtle changes", () => {
    expect(nextChange(14, true)).toBe(10.5);
    expect(nextChange(10, false)).toBe(14.5);
    expect(nextChange(MIN_CHANGE, true)).toBe(MIN_CHANGE);
    expect(basePoints(14)).toBe(100);
    expect(basePoints(3.5)).toBe(200);
    expect(scoreAnswer("rush", "drag", 5, 2).points).toBe(0);
    expect(scoreAnswer("rush", "rush", 14, 5).points).toBe(150);
  });
});
