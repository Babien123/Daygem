import { describe, expect, it } from "vitest";
import { allCodes, candidates, CONFIG_BY, createPuzzle, feedback, scoreCode } from "./logic";

describe("codebreak", () => {
  it("gives classic feedback", () => {
    expect(feedback([0, 1, 2, 3], [0, 1, 2, 3])).toEqual({ exact: 4, near: 0 });
    expect(feedback([0, 1, 2, 3], [3, 2, 1, 0])).toEqual({ exact: 0, near: 4 });
    expect(feedback([0, 1, 2, 3], [0, 4, 5, 1])).toEqual({ exact: 1, near: 1 });
    // Repeats are counted once per matching peg.
    expect(feedback([0, 0, 1, 1], [0, 1, 0, 0])).toEqual({ exact: 1, near: 2 });
    expect(feedback([2, 2, 2, 3], [2, 3, 3, 3])).toEqual({ exact: 2, near: 0 });
  });
  it("counts the code space", () => {
    expect(allCodes(CONFIG_BY.easy)).toHaveLength(120);
    expect(allCodes(CONFIG_BY.normal)).toHaveLength(360);
    expect(allCodes(CONFIG_BY.hard)).toHaveLength(1296);
  });
  it("secrets fit their config and candidates always include the secret", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "daily:9"]) {
        const p = createPuzzle(seed, d);
        expect(p.secrets).toHaveLength(p.config.codes);
        for (const sec of p.secrets) {
          expect(sec).toHaveLength(4);
          sec.forEach((c) => expect(c).toBeLessThan(p.config.colors));
          if (!p.config.repeats) expect(new Set(sec).size).toBe(4);
          const guess = [0, 1, 2, 3];
          const left = candidates(p.config, [{ guess, fb: feedback(sec, guess) }]);
          expect(left.some((c) => c.join() === sec.join())).toBe(true);
        }
      }
  });
  it("scores fewer guesses higher, failure zero", () => {
    const c = CONFIG_BY.normal;
    expect(scoreCode(c, true, 3, 30_000).points).toBeGreaterThan(scoreCode(c, true, 7, 30_000).points);
    expect(scoreCode(c, false, 8, 30_000).points).toBe(0);
  });
});
