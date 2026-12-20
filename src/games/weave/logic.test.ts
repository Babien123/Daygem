import { describe, expect, it } from "vitest";
import { isPlayable } from "@/games/kit/words-extra";
import { createWeave, interleave, PLAN, ROUNDS, scoreRound, solves, split } from "./logic";

describe("weave", () => {
  it("builds eight fair strands", () => {
    for (let s = 0; s < 150; s++) {
      const rounds = createWeave(`s${s}`);
      expect(rounds.length).toBe(ROUNDS);
      const words = rounds.flatMap((r) => [r.a, r.b]);
      expect(new Set(words).size).toBe(words.length);
      rounds.forEach((r, i) => {
        expect([r.a.length, r.b.length]).toEqual(PLAN[i]);
        expect(isPlayable(r.a) && isPlayable(r.b)).toBe(true);
        expect(interleave(r.a, r.b, r.mask)).toBe(r.letters);
        expect(r.mask.filter(Boolean).length).toBe(r.a.length);
        // Not simply one word then the other, and no long runs.
        let run = 1;
        for (let j = 1; j < r.mask.length; j++) {
          run = r.mask[j] === r.mask[j - 1] ? run + 1 : 1;
          expect(run).toBeLessThanOrEqual(3);
        }
        const lifted = new Set(r.mask.flatMap((m, j) => (m ? [j] : [])));
        expect(split(r.letters, lifted)).toEqual([r.a, r.b]);
        expect(solves(r.letters, lifted)).toBe(true);
      });
    }
  });
  it("accepts any real split and rejects others", () => {
    expect(solves("SMAOOLNT", new Set([0, 2, 5, 7]))).toBe(true);
    // The other way round is fine too.
    expect(solves("SMAOOLNT", new Set([1, 3, 4, 6]))).toBe(true);
    expect(solves("SMAOOLNT", new Set([0, 1, 2]))).toBe(false);
    expect(solves("SMAOOLNT", new Set())).toBe(false);
  });
  it("scores", () => {
    expect(scoreRound(false, 1000, 3, null).points).toBe(0);
    expect(scoreRound(true, 1000, 0, ["A", "B"]).points).toBe(200);
    expect(scoreRound(true, 60_000, 0, ["A", "B"]).points).toBe(100);
    expect(scoreRound(true, 60_000, 5, ["A", "B"]).points).toBe(150);
  });
});
