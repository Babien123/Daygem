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

describe("next in line difficulties", () => {
  it("every level makes ten valid puzzles with its own time", () => {
    const ms = { easy: 20_000, normal: 15_000, hard: 15_000 } as const;
    for (const d of ["easy", "normal", "hard"] as const) {
      for (let s = 0; s < 200; s++) {
        const ps = createPuzzles(`d${s}`, d);
        expect(ps).toHaveLength(10);
        for (const p of ps) {
          expect(p.timeMs).toBe(ms[d]);
          expect(new Set(p.options).size).toBe(4);
          expect(p.options).toContain(p.answer);
          expect(p.options.every((o) => Number.isInteger(o) && o > 0)).toBe(true);
        }
      }
    }
  });
  it("normal is the daily puzzle exactly", () => {
    expect(createPuzzles("2026-12-21", "normal")).toEqual(createPuzzles("2026-12-21"));
  });
  it("hard ends with the two-step rules", () => {
    const ps = createPuzzles("h", "hard");
    expect(ps.slice(-4).every((p) => !/each time/.test(p.rule))).toBe(true);
  });
});
