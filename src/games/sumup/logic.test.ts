import { describe, expect, it } from "vitest";
import { SumGame, scoreClear } from "./logic";

/** Is there a subset of the board summing to the target? */
function solvable(g: SumGame): boolean {
  const vals = g.board.map((t) => t.value);
  const reach = new Set([0]);
  for (const v of vals) for (const r of [...reach]) reach.add(r + v);
  return reach.has(g.target);
}

describe("sum up", () => {
  it("always has a solution, after many clears", () => {
    const g = new SumGame("a");
    for (let i = 0; i < 40; i++) {
      expect(solvable(g)).toBe(true);
      g.clear(g.board.slice(0, 2).map((t) => t.id));
    }
    expect(g.board).toHaveLength(16);
  });
  it("is deterministic and scores by tiles", () => {
    expect(new SumGame("x").target).toBe(new SumGame("x").target);
    expect(scoreClear(4).points).toBe(100);
  });
});
