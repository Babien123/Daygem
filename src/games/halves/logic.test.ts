import { describe, expect, it } from "vitest";
import { BOARDS, clashes, createBoards, pairOf, PLAN, scoreJoin, TIERS } from "./logic";

describe("halves", () => {
  it("the list is clean", () => {
    const all = TIERS.flat();
    expect(all.length).toBeGreaterThanOrEqual(180);
    expect(new Set(all.map(([l, r]) => l + r)).size).toBe(all.length);
    for (const [l, r] of all) {
      expect(l).toMatch(/^[A-Z]{3,}$/);
      expect(r).toMatch(/^[A-Z]{3,}$/);
    }
    expect(clashes("SUN", "SHINE")).toBe(true);
  });
  it("every board has exactly one way to pair up", () => {
    for (let s = 0; s < 200; s++) {
      const boards = createBoards(`s${s}`);
      expect(boards.length).toBe(BOARDS);
      boards.forEach((b, i) => {
        expect(b.pairs.length).toBe(PLAN[i]!.pairs);
        expect(b.lefts.length).toBe(PLAN[i]!.pairs + PLAN[i]!.spareLeft);
        expect(b.rights.length).toBe(PLAN[i]!.pairs + PLAN[i]!.spareRight);
        expect(new Set([...b.lefts, ...b.rights]).size).toBe(b.lefts.length + b.rights.length);
        for (const l of b.lefts) for (const r of b.rights) if (!pairOf(b, l, r)) expect(clashes(l, r), `${l}+${r}`).toBe(false);
      });
      const words = boards.flatMap((b) => b.pairs.map(([l, r]) => l + r));
      expect(new Set(words).size).toBe(words.length);
    }
  });
  it("is deterministic and scores", () => {
    expect(createBoards("x")).toEqual(createBoards("x"));
    expect(scoreJoin("SUN", "FLOWER", 500, true, 0).points).toBe(160);
    expect(scoreJoin("SUN", "FLOWER", 20_000, true, 5).points).toBe(150);
    expect(scoreJoin("SUN", "FLOWER", 20_000, false, 5).points).toBe(100);
  });
});
