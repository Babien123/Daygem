import { describe, expect, it } from "vitest";
import { createTune, earOnly, KEYS, levelPoints, MAX_LEVEL, noteMs } from "./logic";

describe("refrain", () => {
  it("makes a deterministic tune with no triple repeats", () => {
    for (let s = 0; s < 100; s++) {
      const t = createTune(`s${s}`);
      expect(t).toEqual(createTune(`s${s}`));
      expect(t).toHaveLength(MAX_LEVEL);
      for (let i = 0; i < t.length; i++) {
        expect(t[i]).toBeGreaterThanOrEqual(0);
        expect(t[i]).toBeLessThan(KEYS);
        if (i >= 2) expect(t[i] === t[i - 1] && t[i] === t[i - 2]).toBe(false);
      }
    }
  });
  it("goes ear-only and pays double for it", () => {
    expect(earOnly(3)).toBe(false);
    expect(earOnly(4)).toBe(true);
    expect(levelPoints(3).points).toBe(30);
    expect(levelPoints(4).points).toBe(80);
    expect(noteMs(20)).toBe(330);
  });
});
