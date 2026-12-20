import { describe, expect, it } from "vitest";
import { createKnots, crossings, ROUNDS, strandPath } from "./logic";
import { scoreObs } from "@/games/kit/observation-rounds";

describe("tangle", () => {
  it("is deterministic and seed dependent", () => {
    expect(createKnots("a")).toEqual(createKnots("a"));
    expect(createKnots("a")).not.toEqual(createKnots("b"));
  });

  it("keeps every layer a permutation and the answer consistent", () => {
    for (let s = 0; s < 200; s++) {
      const knots = createKnots(`s${s}`);
      expect(knots).toHaveLength(ROUNDS);
      for (const k of knots) {
        for (const layer of k.slots) expect([...layer].sort((a, b) => a - b)).toEqual([...Array(k.strands).keys()]);
        expect(k.slots[k.slots.length - 1]![k.start]).toBe(k.answer);
        for (let l = 1; l < k.slots.length; l++) expect(crossings(k.slots[l - 1]!, k.slots[l]!)).toBeGreaterThan(0);
      }
    }
  });

  it("grows harder: more threads, more layers", () => {
    const k = createKnots("ramp");
    expect(k[ROUNDS - 1]!.strands).toBeGreaterThan(k[0]!.strands);
    expect(k[ROUNDS - 1]!.slots.length).toBeGreaterThan(k[0]!.slots.length);
    const total = (i: number) => k[i]!.slots.slice(1).reduce((t, l, j) => t + crossings(k[i]!.slots[j]!, l), 0);
    expect(total(ROUNDS - 1)).toBeGreaterThan(total(0));
  });

  it("draws a path for every thread", () => {
    const k = createKnots("p")[3]!;
    for (let s = 0; s < k.strands; s++) expect(strandPath(k, s)).toMatch(/^M[\d. ]+L[\d. ]+( C[\d. ]+)+ L[\d. ]+$/);
  });

  it("scores right answers with speed and combo, misses with zero", () => {
    expect(scoreObs(false, 100, 10000, 3).points).toBe(0);
    const fast = scoreObs(true, 500, 10000, 0);
    const slow = scoreObs(true, 9000, 10000, 0);
    expect(fast.points).toBeGreaterThan(slow.points);
    expect(scoreObs(true, 500, 10000, 5).points).toBe(Math.round(fast.points * 1.5));
  });
});
