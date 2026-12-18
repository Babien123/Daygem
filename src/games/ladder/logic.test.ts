import { describe, expect, it } from "vitest";
import { neighbours, tierOf } from "@/games/kit/words-dict";
import { FIVES, FOURS } from "./data";
import { createLadders, distancesTo, positionsFor, scoreClimb, solutionFrom, tryStep } from "./logic";

/** Shortest path using only words up to `maxTier`. */
function par(a: string, b: string, maxTier: number): number | undefined {
  const d = new Map([[a, 0]]);
  let q = [a];
  while (q.length) {
    const nq: string[] = [];
    for (const w of q)
      for (const n of neighbours(w))
        if (!d.has(n) && (tierOf(n) ?? 9) <= maxTier) {
          d.set(n, d.get(w)! + 1);
          nq.push(n);
        }
    q = nq;
  }
  return d.get(b);
}

describe("ladder", () => {
  it("every pair has the par it claims, reachable with everyday words", () => {
    for (const [a, b, p] of [...FOURS, ...FIVES]) {
      expect(tierOf(a), a).toBeLessThanOrEqual(1);
      expect(tierOf(b), b).toBeLessThanOrEqual(1);
      expect(distancesTo(b).get(a), `${a}-${b}`).toBe(p);
      expect(par(a, b, 1), `${a}-${b} everyday`).toBe(p);
    }
  }, 60_000);
  it("pairs are unique", () => {
    const keys = [...FOURS, ...FIVES].map(([a, b]) => [a, b].sort().join("-"));
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("solutions are shortest and use real words", () => {
    for (const l of createLadders("s")) {
      const path = solutionFrom(l.from, l.to);
      expect(path.length - 1).toBe(l.par);
      expect(path[path.length - 1]).toBe(l.to);
      for (const w of path) expect(tierOf(w)).toBeDefined();
    }
  });
  it("ladders grow and are deterministic", () => {
    const ls = createLadders("x");
    expect(ls).toEqual(createLadders("x"));
    expect(ls.map((l) => l.from.length)).toEqual([4, 4, 4, 5, 5]);
    expect(ls[0]!.par).toBeLessThanOrEqual(ls[2]!.par);
  });
  it("steps and scoring", () => {
    expect(tryStep("COLD", 0, "B")).toEqual({ ok: true, word: "BOLD" });
    expect(tryStep("COLD", 0, "C").ok).toBe(false);
    expect(tryStep("COLD", 0, "X").ok).toBe(false);
    expect(positionsFor("COLD", "R")).toContain(2);
    const l = { index: 0, from: "COLD", to: "WARM", par: 4 };
    expect(scoreClimb(l, true, 4, 1000, 0, 0).points).toBe(350);
    expect(scoreClimb(l, true, 5, 90_000, 0, 0).points).toBe(180);
    expect(scoreClimb(l, true, 4, 90_000, 1, 0).points).toBe(220);
    expect(scoreClimb(l, false, 2, 90_000, 0, 3).points).toBe(0);
  });
});
