import { describe, expect, it } from "vitest";
import { createPairs, ROUNDS, scoreAnswer, valueText } from "./logic";

describe("weigh in", () => {
  it("never deals a tie, and marks the bigger side correctly", () => {
    for (let s = 0; s < 200; s++) {
      const pairs = createPairs(`w${s}`);
      expect(pairs).toHaveLength(ROUNDS);
      for (const p of pairs) {
        const l = p.left.num / p.left.den;
        const r = p.right.num / p.right.den;
        expect(l).not.toBe(r);
        expect(p.bigger).toBe(l > r ? 0 : 1);
        expect(p.left.label).not.toBe(p.right.label);
      }
    }
    expect(createPairs("x")).toEqual(createPairs("x"));
  });
  it("labels evaluate to their values", () => {
    for (const p of createPairs("labels")) {
      for (const side of [p.left, p.right]) {
        const m = side.label.match(/^(\d+)% of (\d+)$/);
        const v = m ? (Number(m[1]) * Number(m[2])) / 100 : side.label.includes("/") ? Number(side.label.split("/")[0]) / Number(side.label.split("/")[1]) : side.label.endsWith("²") ? Number(side.label.slice(0, -1)) ** 2 : side.label.split(" + ").length > 1 ? side.label.split(" + ").reduce((a, b) => a + Number(b), 0) : side.label.split(" × ").reduce((a, b) => a * Number(b), 1);
        expect(v).toBeCloseTo(side.num / side.den, 9);
      }
    }
  });
  it("scores right answers with speed and combo", () => {
    expect(scoreAnswer(true, 500, 0).points).toBe(200);
    expect(scoreAnswer(true, 500, 5).points).toBe(300);
    expect(scoreAnswer(false, 500, 5).points).toBe(0);
    expect(valueText({ label: "", num: 3, den: 8 })).toBe("0.375");
  });
});
