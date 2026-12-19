import { describe, expect, it } from "vitest";
import { boardBonus, createBoards, isSlip, PLAN, scorePair } from "./logic";

describe("pairs", () => {
  it("deals every symbol exactly twice, with distinct symbols", () => {
    for (const seed of ["a", "b", "daily:7"]) {
      const boards = createBoards(seed);
      expect(boards).toHaveLength(PLAN.length);
      for (const b of boards) {
        expect(b.cards).toHaveLength(b.cols * b.rows);
        const counts = new Map<number, number>();
        for (const c of b.cards) counts.set(c, (counts.get(c) ?? 0) + 1);
        expect([...counts.values()].every((n) => n === 2)).toBe(true);
        expect(counts.size).toBe(b.symbols.length);
        expect(new Set(b.symbols.map((s) => `${s.shape}-${s.colour}`)).size).toBe(b.symbols.length);
        if (b.twins) expect(new Set(b.symbols.map((s) => s.shape)).size).toBe(b.symbols.length / 2);
      }
    }
  });
  it("is deterministic", () => {
    expect(createBoards("x")).toEqual(createBoards("x"));
  });
  it("only counts avoidable misses as slips", () => {
    const cards = [0, 1, 0, 1];
    expect(isSlip(cards, new Set(), 0, 1)).toBe(false);
    expect(isSlip(cards, new Set([1]), 0, 1)).toBe(true);
    expect(isSlip(cards, new Set([2]), 0, 1)).toBe(true);
    expect(isSlip(cards, new Set([3]), 0, 1)).toBe(false);
  });
  it("scores pairs with a combo and pays a board bonus", () => {
    expect(scorePair(0, 0).points).toBe(100);
    expect(scorePair(3, 0).points).toBe(130);
    expect(scorePair(9, 0).points).toBe(150);
    const b = createBoards("a")[0]!;
    expect(boardBonus(b, 12_400, 2, true)).toEqual({ time: 72, clean: 80, total: 152 });
    expect(boardBonus(b, 0, 0, false).total).toBe(0);
  });
});
