import { describe, expect, it } from "vitest";
import { allTopsVisible, createRounds, PLAN, PLANS, rotate, ROUNDS, scoreAnswer, topVisibility, totalOf } from "./logic";

describe("blocks", () => {
  it("measures top visibility", () => {
    expect(topVisibility([[1, 0], [0, 0]], 0, 0)).toBe(1);
    // A taller column diagonally in front hides the top completely.
    expect(topVisibility([[1, 0], [0, 2]], 0, 0)).toBe(0);
    expect(allTopsVisible([[1, 0], [0, 2]])).toBe(false);
    expect(allTopsVisible([[2, 1], [1, 1]])).toBe(true);
  });
  it("rotation keeps the count", () => {
    const h = [[1, 2, 3], [0, 1, 2], [0, 0, 1]];
    expect(totalOf(rotate(h))).toBe(totalOf(h));
    expect(rotate(rotate(rotate(rotate(h))))).toEqual(h);
  });
  it("rounds follow the plan and are fair", () => {
    for (let s = 0; s < 40; s++) {
      const r = createRounds(`s${s}`);
      expect(r).toHaveLength(ROUNDS);
      r.forEach((x, i) => {
        expect(x.heights).toHaveLength(PLAN[i]!.n);
        expect(Math.max(...x.heights.flat())).toBeLessThanOrEqual(PLAN[i]!.maxH);
        expect(allTopsVisible(x.heights)).toBe(true);
        expect(x.total).toBe(totalOf(x.heights));
      });
    }
  });
  for (const diff of ["easy", "hard"] as const) {
    it(`${diff} stacks follow their plan and keep every top visible`, () => {
      for (let s = 0; s < 15; s++) {
        const r = createRounds(`s${s}`, diff);
        r.forEach((x, i) => {
          expect(x.heights).toHaveLength(PLANS[diff][i]!.n);
          expect(Math.max(...x.heights.flat())).toBeLessThanOrEqual(PLANS[diff][i]!.maxH);
          expect(allTopsVisible(x.heights)).toBe(true);
        });
      }
    });
  }
  it("normal stacks are unchanged by the difficulty work", () => {
    expect(createRounds("daily:2:blocks")).toEqual(createRounds("daily:2:blocks", "normal"));
  });
  it("scores exact, off by one and miss", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.total, 1000, 0).points).toBe(250);
    expect(scoreAnswer(r, r.total + 1, 1000, 0).points).toBe(50);
    expect(scoreAnswer(r, r.total - 3, 1000, 0).points).toBe(0);
    expect(scoreAnswer(r, null, 1000, 0).points).toBe(0);
  });
});
