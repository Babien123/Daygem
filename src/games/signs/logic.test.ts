import { describe, expect, it } from "vitest";
import { createPuzzles, divisionsExact, evaluate, scoreSolve, solutions } from "./logic";

describe("signs", () => {
  it("evaluates with normal precedence", () => {
    expect(evaluate([6, 3, 2], ["×", "+"])).toBe(20);
    expect(evaluate([2, 3, 4], ["+", "×"])).toBe(14);
    expect(evaluate([8, 4, 2], ["÷", "÷"])).toBe(1);
    expect(evaluate([9, 3, 2], ["−", "÷"])).toBe(7.5);
    expect(evaluate([5, 0], ["÷"])).toBeNull();
    expect(divisionsExact([7, 2, 2], ["÷", "×"])).toBe(false);
    expect(divisionsExact([8, 2, 3], ["÷", "+"])).toBe(true);
  });
  it("every puzzle has exactly one answer and divides exactly", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (const seed of ["a", "b", "daily:1", "daily:2", "daily:3"]) {
        const ps = createPuzzles(seed, d);
        expect(ps).toHaveLength(60);
        for (const p of ps) {
          expect(evaluate(p.nums, p.ops)).toBe(p.target);
          expect(divisionsExact(p.nums, p.ops)).toBe(true);
          expect(solutions(p.nums, p.target)).toEqual([p.ops]);
          expect(Number.isInteger(p.target)).toBe(true);
          expect(p.target).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
  it("starts with two gaps on normal, then three", () => {
    const ps = createPuzzles("ramp", "normal");
    expect(ps[0]!.ops).toHaveLength(2);
    expect(ps[5]!.ops).toHaveLength(3);
  });
  it("scores first tries with speed and combo, retries half", () => {
    expect(scoreSolve("first", 1000, 0, 2).points).toBe(100 + 70);
    expect(scoreSolve("first", 1000, 5, 2).points).toBe(Math.round(170 * 1.5));
    expect(scoreSolve("retry", 1000, 5, 2).points).toBe(50);
    expect(scoreSolve("skip", 1000, 5, 2).points).toBe(0);
  });
});
