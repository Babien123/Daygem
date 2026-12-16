import { describe, expect, it } from "vitest";
import { EVENTS, formatYear } from "./data";
import { createRounds, GAPS, ROUNDS, scoreAnswer } from "./logic";

describe("earlier", () => {
  it("events are unique", () => {
    expect(new Set(EVENTS.map((e) => e.text)).size).toBe(EVENTS.length);
  });
  it("every round has a pair in its gap band and no event repeats", () => {
    for (let s = 0; s < 300; s++) {
      const r = createRounds(`s${s}`);
      expect(r).toHaveLength(ROUNDS);
      const texts = r.flatMap((x) => x.pair.map((e) => e.text));
      expect(new Set(texts).size).toBe(texts.length);
      r.forEach((x, i) => {
        const [lo, hi] = GAPS[i]!;
        expect(x.gap).toBeGreaterThanOrEqual(lo);
        expect(x.gap).toBeLessThanOrEqual(hi);
        expect(x.pair[x.first].year).toBeLessThan(x.pair[1 - x.first]!.year);
      });
    }
  });
  it("formats years", () => {
    expect(formatYear(-44)).toBe("44 BC");
    expect(formatYear(79)).toBe("AD 79");
    expect(formatYear(1969)).toBe("1969");
  });
  it("scores", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.first, 500, 0).points).toBe(250);
    expect(scoreAnswer(r, (1 - r.first) as 0 | 1, 500, 0).points).toBe(0);
  });
});
