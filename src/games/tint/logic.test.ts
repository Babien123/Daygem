import { describe, expect, it } from "vitest";
import { createLevels, deltaFor, sizeFor, tileColors } from "./logic";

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

describe("tint colours", () => {
  /** sRGB hex to OKLab lightness and chroma. */
  const read = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s) };
  };
  it("keeps the gap in lightness and never deals a grey level", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "c"])
        for (const lv of createLevels(seed, d)) {
          const { base, odd } = tileColors(lv);
          expect(read(odd).l - read(base).l).toBeCloseTo(lv.delta, 1.9);
          expect(Math.min(read(base).c, read(odd).c)).toBeGreaterThan(0.09);
        }
  });
});
