import { describe, expect, it } from "vitest";
import { createTrials, GLOW_FROM, isLiar, LIARS_FROM, scoreAnswer, TRIALS } from "./logic";

describe("arrows", () => {
  it("is deterministic and always answerable", () => {
    expect(createTrials("a")).toEqual(createTrials("a"));
    for (let s = 0; s < 200; s++) {
      const trials = createTrials(`s${s}`);
      expect(trials).toHaveLength(TRIALS);
      for (const t of trials) {
        expect(t.arrows).toHaveLength(5);
        expect(t.arrows[t.target]).toBe(t.answer);
        if (t.rule === "middle") expect(t.target).toBe(2);
        else {
          expect(t.target).not.toBe(2);
          expect(t.arrows[2]).not.toBe(t.answer);
        }
      }
      for (let i = 2; i < TRIALS; i++) expect(new Set(trials.slice(i - 2, i + 1).map((t) => t.answer)).size).toBe(2);
      expect(trials[GLOW_FROM]!.ruleChange).toBe(true);
      expect(trials[LIARS_FROM]!.ruleChange).toBe(true);
    }
  });

  it("has more liars after the calm start", () => {
    let early = 0;
    let late = 0;
    for (let s = 0; s < 100; s++) {
      const trials = createTrials(`l${s}`);
      early += trials.slice(0, LIARS_FROM).filter(isLiar).length / LIARS_FROM;
      late += trials.slice(LIARS_FROM, GLOW_FROM).filter(isLiar).length / (GLOW_FROM - LIARS_FROM);
    }
    expect(late).toBeGreaterThan(early * 2);
  });

  it("scores speed with combo", () => {
    expect(scoreAnswer("hit", 280, 0).points).toBe(100);
    expect(scoreAnswer("hit", 280, 5).points).toBe(150);
    expect(scoreAnswer("hit", 2000, 0).points).toBe(30);
    expect(scoreAnswer("wrong", 300, 3).points).toBe(0);
  });
});
