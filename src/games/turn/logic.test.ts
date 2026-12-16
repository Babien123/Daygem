import { describe, expect, it } from "vitest";
import { type Cell, createCards, isChiral, scorePick } from "./logic";

describe("turn", () => {
  it("detects chirality", () => {
    const L: Cell[] = [[0, 0], [0, 1], [0, 2], [1, 2]];
    const T: Cell[] = [[0, 0], [1, 0], [2, 0], [1, 1]];
    expect(isChiral(L)).toBe(true);
    expect(isChiral(T)).toBe(false);
  });
  it("every card is chiral and turned", () => {
    for (const c of createCards("a")) {
      expect(isChiral(c.cells)).toBe(true);
      expect(Math.abs(c.angle - c.baseAngle) % 360).toBeGreaterThanOrEqual(60);
    }
  });
  it("scores", () => {
    const c = createCards("a")[0]!;
    expect(scorePick(c, c.mirrored, 500, 0).points).toBe(100);
    expect(scorePick(c, !c.mirrored, 500, 0).points).toBe(0);
  });
});
