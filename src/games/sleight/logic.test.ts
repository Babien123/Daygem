import { describe, expect, it } from "vitest";
import { createRounds, ROUNDS, scoreAnswer, SPEED, track } from "./logic";

describe("sleight shuffles", () => {
  it("tracks the gem through swaps", () => {
    expect(track(0, [[[0, 2]], [[1, 2]], [[3, 4]]])).toBe(1);
    expect(track(2, [[[0, 1], [2, 3]]])).toBe(3);
  });

  it("is deterministic and the answer follows the moves", () => {
    expect(createRounds("x")).toEqual(createRounds("x"));
    for (let s = 0; s < 300; s++) {
      const rounds = createRounds(`s${s}`);
      expect(rounds).toHaveLength(ROUNDS);
      for (const r of rounds) {
        expect(track(r.start, r.steps)).toBe(r.answer);
        for (const step of r.steps) {
          const slots = step.flat();
          expect(new Set(slots).size).toBe(slots.length); // pairs in one step never share a tile
          for (const v of slots) expect(v).toBeGreaterThanOrEqual(0), expect(v).toBeLessThan(r.tiles);
        }
      }
    }
  });

  it("never repeats the same swap back to back", () => {
    for (let s = 0; s < 200; s++) {
      for (const r of createRounds(`r${s}`)) {
        const key = (st: [number, number][]) => st.map(([a, b]) => [Math.min(a, b), Math.max(a, b)].join("-")).sort().join("|");
        for (let i = 1; i < r.steps.length; i++) expect(key(r.steps[i]!)).not.toBe(key(r.steps[i - 1]!));
      }
    }
  });

  it("gets faster and longer, and the gem doesn't usually end where it started", () => {
    let same = 0;
    let total = 0;
    for (let s = 0; s < 200; s++) {
      const rounds = createRounds(`d${s}`);
      for (let i = 1; i < rounds.length; i++) {
        expect(rounds[i]!.swapMs).toBeLessThan(rounds[i - 1]!.swapMs);
        expect(rounds[i]!.steps.length).toBeGreaterThan(rounds[i - 1]!.steps.length);
      }
      for (const r of rounds) (total++, r.start === r.answer && same++);
    }
    expect(same / total).toBeLessThan(0.3);
  });
});

describe("sleight scoring", () => {
  const r = createRounds("score")[0]!;
  it("pays base plus a steep speed bonus from when the tiles stop", () => {
    const wrong = (r.answer + 1) % r.tiles;
    expect(scoreAnswer(r, wrong, 300).points).toBe(0);
    expect(scoreAnswer(r, null, 5000).points).toBe(0);
    expect(scoreAnswer(r, r.answer, 100).points).toBe(100 + SPEED.max);
    expect(scoreAnswer(r, r.answer, 3000).points).toBe(100);
    expect(scoreAnswer(r, r.answer, 100, 5).points).toBe(Math.round(600 * 1.5));
  });
});
