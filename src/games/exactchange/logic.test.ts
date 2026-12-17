import { describe, expect, it } from "vitest";
import { bestPayment, createPuzzle, fewestTable, greedyCount, ROUNDS, scoreAnswer } from "./logic";

describe("exact change", () => {
  it("finds the fewest coins where greedy fails", () => {
    expect(greedyCount([1, 4, 9, 15], 18)).toBe(4);
    expect(fewestTable([1, 4, 9, 15], 18)[18]).toBe(2);
    expect(bestPayment([1, 4, 9, 15], 18)).toEqual([9, 9]);
  });
  it("makes eight payable amounts with mostly traps", () => {
    for (const seed of ["a", "b", "c", "daily:1", "daily:2"]) {
      const p = createPuzzle(seed);
      expect(p.coins[0]).toBe(1);
      expect(new Set(p.coins).size).toBe(4);
      expect(p.rounds).toHaveLength(ROUNDS);
      expect(new Set(p.rounds.map((r) => r.amount)).size).toBe(ROUNDS);
      expect(p.rounds.filter((r) => r.trap).length).toBe(6);
      for (const r of p.rounds) {
        const pay = bestPayment(p.coins, r.amount);
        expect(pay.reduce((a, b) => a + b, 0)).toBe(r.amount);
        expect(pay.length).toBe(r.fewest);
      }
    }
  });
  it("scores fewest coins fully, extra coins less", () => {
    const r = { index: 0, amount: 18, fewest: 2, trap: true };
    expect(scoreAnswer(r, 2, 3000, 0).points).toBe(160);
    expect(scoreAnswer(r, 3, 3000, 0).points).toBe(70);
    expect(scoreAnswer(r, 9, 3000, 0).points).toBe(0);
    expect(scoreAnswer(r, null, 3000, 0).points).toBe(0);
  });
});
