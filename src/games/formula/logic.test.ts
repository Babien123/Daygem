import { describe, expect, it } from "vitest";
import { FACTS } from "./data";
import { createRounds, evaluate, isNear, MAX_ANSWER, ROUNDS, scoreAnswer } from "./logic";

describe("formula", () => {
  it("has clean facts", () => {
    expect(FACTS.length).toBeGreaterThanOrEqual(130);
    expect(new Set(FACTS.map((f) => f.label)).size).toBe(FACTS.length);
    for (const f of FACTS) {
      expect(Number.isInteger(f.value) && f.value > 0, f.label).toBe(true);
      expect(f.label.trim()).toBe(f.label);
      expect(f.label, "label must not give the number away").not.toContain(String(f.value));
    }
  });
  it("evaluates times before plus and minus", () => {
    expect(evaluate([8, 4], ["×"])).toBe(32);
    expect(evaluate([2, 3, 4], ["+", "×"])).toBe(14);
    expect(evaluate([2, 3, 4], ["×", "+"])).toBe(10);
    expect(evaluate([10, 3, 4], ["−", "+"])).toBe(11);
    expect(evaluate([10, 3, 4], ["+", "−"])).toBe(9);
  });
  it("deals eight fair sums with no fact twice", () => {
    for (let i = 0; i < 300; i++) {
      const rounds = createRounds(`s${i}`);
      expect(rounds).toHaveLength(ROUNDS);
      const labels = rounds.flatMap((r) => r.facts.map((f) => f.label));
      expect(new Set(labels).size).toBe(labels.length);
      for (const r of rounds) {
        expect(r.ops).toHaveLength(r.facts.length - 1);
        expect(r.answer).toBe(evaluate(r.facts.map((f) => f.value), r.ops));
        expect(r.answer).toBeGreaterThan(0);
        expect(r.answer).toBeLessThanOrEqual(MAX_ANSWER);
      }
      expect(rounds[ROUNDS - 1]!.facts).toHaveLength(3);
    }
  });
  it("scores exact, close and wrong", () => {
    const r = createRounds("a")[0]!;
    expect(scoreAnswer(r, r.answer, 1000, 0).points).toBe(160);
    expect(scoreAnswer(r, r.answer, 1000, 3).points).toBe(208);
    expect(scoreAnswer(r, r.answer + 1, 1000, 3).points).toBe(30);
    expect(scoreAnswer(r, null, 1000, 3).points).toBe(0);
    expect(isNear(100, 104)).toBe(true);
    expect(isNear(100, 110)).toBe(false);
    expect(isNear(10, 12)).toBe(true);
  });
});
