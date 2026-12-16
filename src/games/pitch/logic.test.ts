import { describe, expect, it } from "vitest";
import { createPairs, finest, MAX_PAIRS, MIN_CENTS, nextCents, scoreAnswer, START_CENTS } from "./logic";

describe("pitch", () => {
  it("is deterministic and mixes up/down", () => {
    const p = createPairs("x");
    expect(p).toEqual(createPairs("x"));
    expect(p).toHaveLength(MAX_PAIRS);
    expect(p.some((x) => x.up)).toBe(true);
    expect(p.some((x) => !x.up)).toBe(true);
  });
  it("narrows on right, widens on wrong, within bounds", () => {
    expect(nextCents(START_CENTS, true)).toBeLessThan(START_CENTS);
    expect(nextCents(100, false)).toBe(150);
    expect(Number.isInteger(nextCents(77, true))).toBe(true);
    expect(nextCents(START_CENTS, false)).toBe(START_CENTS);
    let c = START_CENTS;
    for (let i = 0; i < 40; i++) c = nextCents(c, true);
    expect(c).toBe(MIN_CENTS);
  });
  it("pays more for finer differences", () => {
    expect(scoreAnswer(300, true).points).toBe(100);
    expect(scoreAnswer(3, true).points).toBe(1000);
    expect(scoreAnswer(50, false).points).toBe(0);
    expect(finest([scoreAnswer(80, true), scoreAnswer(40, false), scoreAnswer(60, true)])).toBe(60);
  });
});
