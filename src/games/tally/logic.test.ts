import { describe, expect, it } from "vitest";
import { apply, createChains, ROUNDS, scoreAnswer } from "./logic";

describe("tally", () => {
  it("keeps every running total whole and between 1 and 99", () => {
    for (let s = 0; s < 100; s++) {
      const chains = createChains(`t${s}`);
      expect(createChains(`t${s}`)).toEqual(chains);
      expect(chains).toHaveLength(ROUNDS);
      chains.forEach((c, i) => {
        expect(c.ops).toHaveLength(4 + i);
        let v = c.start;
        for (const op of c.ops) {
          v = apply(v, op);
          expect(Number.isInteger(v)).toBe(true);
          expect(v).toBeGreaterThanOrEqual(1);
          expect(v).toBeLessThanOrEqual(99);
        }
        expect(v).toBe(c.answer);
      });
    }
  });
  it("pays for the right total, faster is better", () => {
    const c = createChains("x")[2]!;
    expect(scoreAnswer(c, c.answer + 1, 1000).points).toBe(0);
    expect(scoreAnswer(c, c.answer, 700).points).toBe(150 + 100 + 40);
    expect(scoreAnswer(c, c.answer, 3000).points).toBeLessThan(290);
    expect(scoreAnswer(c, null, 0).right).toBe(false);
  });
});
