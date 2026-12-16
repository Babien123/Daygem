import { describe, expect, it } from "vitest";
import { WORDS } from "./data";
import { createRounds, diffSpan, ROUNDS, scoreAnswer } from "./logic";

describe("spellbound", () => {
  it("every word has three distinct wrong spellings", () => {
    const all = new Set<string>();
    for (const x of WORDS) {
      const opts = [x.right, ...x.wrong];
      expect(new Set(opts).size).toBe(4);
      for (const o of opts) {
        expect(all.has(o)).toBe(false);
        all.add(o);
      }
    }
    for (const t of [1, 2, 3]) expect(WORDS.filter((x) => x.tier === t).length).toBeGreaterThanOrEqual(10);
  });
  it("rounds have four options, one right, no repeats", () => {
    for (let s = 0; s < 200; s++) {
      const r = createRounds(`s${s}`);
      expect(r).toHaveLength(ROUNDS);
      expect(new Set(r.map((x) => x.word.right)).size).toBe(ROUNDS);
      for (const x of r) expect(x.options.filter((o) => o === x.word.right)).toHaveLength(1);
    }
  });
  it("finds the differing span", () => {
    expect(diffSpan("receive", "recieve")).toEqual([3, 5]);
    expect(diffSpan("until", "untill")).toEqual([5, 5]);
  });
  it("scores", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.word.right, 500, 0).points).toBe(250);
    expect(scoreAnswer(r, r.word.wrong[0], 500, 0).points).toBe(0);
  });
});
