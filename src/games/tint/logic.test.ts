import { describe, expect, it } from "vitest";
import { createLevels, deltaFor, sizeFor } from "./logic";

describe("tint", () => {
  it("grows and gets subtler", () => {
    expect(sizeFor(1)).toBe(2);
    expect(sizeFor(40)).toBe(8);
    expect(deltaFor(1)).toBeGreaterThan(deltaFor(20));
    expect(deltaFor(200)).toBeCloseTo(0.018);
  });
  it("odd tile is inside the grid", () => {
    for (const l of createLevels("a")) expect(l.odd).toBeLessThan(l.size * l.size);
    expect(createLevels("a")).toEqual(createLevels("a"));
  });
});

describe("tint difficulty", () => {
  it("normal is unchanged by the difficulty option", () => {
    expect(createLevels("a", "normal")).toEqual(createLevels("a"));
  });
  it("easy is bolder and hard is fainter than normal at the same level", () => {
    const [e, n, h] = (["easy", "normal", "hard"] as const).map((d) => createLevels("a", d));
    for (const k of [0, 10, 25]) {
      expect(Math.abs(e![k]!.delta)).toBeGreaterThan(Math.abs(n![k]!.delta));
      expect(Math.abs(h![k]!.delta)).toBeLessThan(Math.abs(n![k]!.delta));
    }
    expect(Math.max(...e!.map((l) => l.size))).toBeLessThanOrEqual(6);
    expect(Math.max(...h!.map((l) => l.size))).toBe(9);
  });
});
