import { describe, expect, it } from "vitest";
import { createRounds, cubesOf, frontOf, mostOf, parOf, parStack, PLANS, ROUNDS, same, scoreRound, sideOf } from "./logic";

/** Brute-force minimum for tiny grids, to check the formula. */
function brute(front: number[], side: number[]): number {
  const n = front.length;
  let best = Infinity;
  const h = Array.from({ length: n }, () => Array.from({ length: n }, () => 0));
  const rec = (i: number) => {
    if (i === n * n) {
      if (same(frontOf(h), front) && same(sideOf(h), side)) best = Math.min(best, cubesOf(h));
      return;
    }
    const x = i % n;
    const y = Math.floor(i / n);
    for (let v = 0; v <= Math.min(front[x]!, side[y]!); v++) {
      h[y]![x] = v;
      rec(i + 1);
    }
    h[y]![x] = 0;
  };
  rec(0);
  return best;
}

describe("cast", () => {
  it("par matches a brute-force search", () => {
    const cases: [number[], number[]][] = [
      [[1, 2, 3], [3, 2, 1]],
      [[3, 3, 1], [3, 1, 1]],
      [[2, 0, 2], [1, 2, 2]],
      [[3, 1, 2], [2, 3, 3]],
    ];
    for (const [f, s] of cases) {
      expect(parOf(f, s)).toBe(brute(f, s));
      const st = parStack(f, s);
      expect(frontOf(st)).toEqual(f);
      expect(sideOf(st)).toEqual(s);
      expect(cubesOf(st)).toBe(parOf(f, s));
    }
    expect(mostOf([1, 2], [2, 2])).toBe(6);
  });

  it("rounds are solvable at par, with room to overshoot", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (let k = 0; k < 40; k++) {
        const rs = createRounds(`s${k}`, d);
        expect(rs).toHaveLength(ROUNDS);
        rs.forEach((r, i) => {
          expect(r.n).toBe(PLANS[d][i]!.n);
          expect(Math.max(...r.front)).toBe(Math.max(...r.side));
          expect(frontOf(r.example)).toEqual(r.front);
          expect(sideOf(r.example)).toEqual(r.side);
          expect(cubesOf(r.example)).toBe(r.par);
          expect(r.most).toBeGreaterThan(r.par);
          if (r.n === 3) expect(brute(r.front, r.side)).toBe(r.par);
        });
      }
  });

  it("scores", () => {
    const r = createRounds("x")[0]!;
    expect(scoreRound(r, r.example, 0, 0).points).toBe(250);
    expect(scoreRound(r, r.example, 0, 0).correct).toBe(true);
    const full = r.side.map((s) => r.front.map((f) => Math.min(f, s)));
    const a = scoreRound(r, full, r.ms, 4);
    expect(a.matched).toBe(true);
    expect(a.thrift).toBe(Math.max(0, 100 - 25 * (r.most - r.par)));
    expect(a.multiplier).toBe(1);
    expect(scoreRound(r, full.map((row) => row.map(() => 0)), 0, 0).points).toBe(0);
  });
});
