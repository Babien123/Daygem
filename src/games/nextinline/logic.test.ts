import { describe, expect, it } from "vitest";
import { createPuzzles, scoreAnswer } from "./logic";

describe("next in line", () => {
  it("makes ten puzzles with four distinct options including the answer", () => {
    for (const seed of ["a", "b", "c", "d", "e", "f", "2026-12-15"]) {
      const ps = createPuzzles(seed);
      expect(ps).toHaveLength(10);
      for (const p of ps) {
        expect(p.options).toHaveLength(4);
        expect(new Set(p.options).size).toBe(4);
        expect(p.options).toContain(p.answer);
        expect(p.terms).toHaveLength(5);
      }
    }
  });
  it("scores", () => {
    const p = createPuzzles("x")[0]!;
    expect(scoreAnswer(p, p.answer, 1000, 0).points).toBe(250);
    expect(scoreAnswer(p, p.answer + 1 === p.answer ? 0 : p.options.find((o) => o !== p.answer)!, 1000, 0).points).toBe(0);
  });
});
