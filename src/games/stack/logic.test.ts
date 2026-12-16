import { describe, expect, it } from "vitest";
import { createLevels, drop, slidePos } from "./logic";

describe("stack", () => {
  it("cuts the overhang", () => {
    const d = drop({ x: 20, w: 40 }, 30, 40);
    expect(d.kept).toEqual({ x: 30, w: 30 });
    expect(d.cut).toEqual({ x: 60, w: 10 });
  });
  it("perfect within tolerance, miss when no overlap", () => {
    expect(drop({ x: 20, w: 40 }, 21, 40).perfect).toBe(true);
    expect(drop({ x: 20, w: 40 }, 70, 20).kept).toBeNull();
  });
  it("slides inside the field", () => {
    const l = createLevels("a")[0]!;
    for (let t = 0; t < 10000; t += 37) {
      const x = slidePos(l, 40, t);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(60);
    }
  });
});
