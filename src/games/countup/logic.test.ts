import { describe, expect, it } from "vitest";
import { boardBonus, createBoards, layoutAt, scoreTap, TOTAL_TAPS } from "./logic";

describe("count up", () => {
  it("builds four deterministic boards, each a full permutation", () => {
    expect(createBoards("x")).toEqual(createBoards("x"));
    for (let s = 0; s < 100; s++) {
      const boards = createBoards(`s${s}`);
      expect(boards.map((b) => b.count)).toEqual([9, 16, 25, 16]);
      expect(boards.reduce((t, b) => t + b.count, 0)).toBe(TOTAL_TAPS);
      for (const b of boards) {
        for (let k = 0; k < b.count; k++) expect([...layoutAt(b, k)].sort((a, c) => a - c)).toEqual(Array.from({ length: b.count }, (_, i) => i + 1));
        if (b.style === "shuffle") expect(b.layouts).toHaveLength(b.count);
        else expect(b.layouts).toHaveLength(1);
      }
    }
  });

  it("scores fast taps higher, wrong taps zero, and pays for clean boards", () => {
    expect(scoreTap(true, 300, 0).points).toBe(80);
    expect(scoreTap(true, 5000, 0).points).toBe(20);
    expect(scoreTap(true, 300, 5).points).toBe(120);
    expect(scoreTap(true, 900, 0).points).toBeLessThan(80);
    expect(scoreTap(false, 300, 5).points).toBe(0);
    expect(boardBonus(0)).toBe(200);
    expect(boardBonus(2)).toBe(50);
  });
});
