import { describe, expect, it } from "vitest";
import { createRounds, integerSolutions, panWeight, rankOf, ROUNDS, scoreAnswer, UNKNOWN_SHAPES, type Shape } from "./logic";

const unknownsIn = (w: Record<Shape, number>) => UNKNOWN_SHAPES.filter((k) => w[k] > 0);

describe("counterweight puzzles", () => {
  it("is deterministic", () => {
    expect(createRounds("x")).toEqual(createRounds("x"));
  });

  it("every clue balances and every puzzle has exactly one answer", () => {
    for (let s = 0; s < 300; s++) {
      const rounds = createRounds(`s${s}`);
      expect(rounds).toHaveLength(ROUNDS);
      for (const r of rounds) {
        for (const c of r.clues) expect(panWeight(c.left, r.weights)).toBe(panWeight(c.right, r.weights));
        const unknowns = unknownsIn(r.weights);
        // Full rank: the weights (and so the answer) are fixed, not just among integers.
        expect(rankOf(r.clues, unknowns)).toBe(unknowns.length);
        const sols = integerSolutions(r.clues, unknowns);
        expect(sols).toHaveLength(1);
        expect(panWeight(r.question, sols[0]!)).toBe(r.answer);
      }
    }
  });

  it("offers four distinct choices including the answer", () => {
    for (let s = 0; s < 300; s++) {
      for (const r of createRounds(`c${s}`)) {
        expect(r.choices).toHaveLength(4);
        expect(new Set(r.choices).size).toBe(4);
        expect(r.choices).toContain(r.answer);
        expect(r.choices.every((c) => c > 0)).toBe(true);
      }
    }
  });

  it("gets harder: more shapes, and later rounds need a chain of reasoning", () => {
    for (let s = 0; s < 100; s++) {
      const rounds = createRounds(`h${s}`);
      expect(unknownsIn(rounds[0]!.weights)).toHaveLength(1);
      expect(unknownsIn(rounds[4]!.weights)).toHaveLength(3);
      for (const r of rounds.slice(2)) {
        const noCircles = r.clues.some((c) => !c.left.circle && !c.right.circle);
        expect(noCircles).toBe(true);
      }
    }
  });

  it("puts the answer in every position over time", () => {
    const pos = new Set<number>();
    for (let s = 0; s < 100; s++) for (const r of createRounds(`p${s}`)) pos.add(r.choices.indexOf(r.answer));
    expect(pos.size).toBe(4);
  });
});

describe("counterweight scoring", () => {
  const r = createRounds("score")[0]!;
  it("pays base plus speed and combo, nothing when wrong", () => {
    const wrong = r.choices.find((c) => c !== r.answer)!;
    expect(scoreAnswer(r, wrong, 1000).points).toBe(0);
    expect(scoreAnswer(r, null, 30000).points).toBe(0);
    expect(scoreAnswer(r, r.answer, 1000).points).toBe(700);
    expect(scoreAnswer(r, r.answer, r.timeMs).points).toBe(100);
    expect(scoreAnswer(r, r.answer, 1000, 2).points).toBe(840);
  });
});

describe("counterweight difficulties", () => {
  it("easy and hard puzzles always have exactly one answer", () => {
    for (const d of ["easy", "hard"] as const) {
      for (let s = 0; s < 150; s++) {
        for (const r of createRounds(`d${s}`, d)) {
          const unknowns = unknownsIn(r.weights);
          expect(rankOf(r.clues, unknowns)).toBe(unknowns.length);
          const sols = integerSolutions(r.clues, unknowns);
          expect(sols).toHaveLength(1);
          expect(panWeight(r.question, sols[0]!)).toBe(r.answer);
          expect(new Set(r.choices).size).toBe(4);
        }
      }
    }
  });
  it("easy never goes past two shapes, hard uses three from round two", () => {
    for (let s = 0; s < 50; s++) {
      expect(Math.max(...createRounds(`e${s}`, "easy").map((r) => unknownsIn(r.weights).length))).toBeLessThanOrEqual(2);
      expect(createRounds(`e${s}`, "hard").slice(1).every((r) => unknownsIn(r.weights).length === 3)).toBe(true);
    }
  });
  it("normal is the daily puzzle exactly", () => {
    expect(createRounds("2026-12-21", "normal")).toEqual(createRounds("2026-12-21"));
  });
});
