import { describe, expect, it } from "vitest";
import { applyFold, createPuzzles, N, unfold } from "./logic";

describe("fold", () => {
  it("unfolds a single left fold by mirroring", () => {
    const f = applyFold({ x: 0, y: 0, w: N, h: N }, "left");
    expect(f.after).toEqual({ x: 2, y: 0, w: 2, h: 4 });
    // Punch at (2,0) -> mirror (1,0)
    expect(unfold([2], [f])).toEqual([1, 2]);
  });
  it("two folds give four holes per punch", () => {
    const a = applyFold({ x: 0, y: 0, w: N, h: N }, "right");
    const b = applyFold(a.after, "down");
    expect(b.after).toEqual({ x: 0, y: 2, w: 2, h: 2 });
    expect(unfold([8], [a, b])).toHaveLength(4);
  });
  it("puzzles have four distinct options, one correct", () => {
    for (const seed of ["a", "b", "c", "d", "e", "2026-12-15"]) {
      for (const p of createPuzzles(seed)) {
        const keys = p.options.map((o) => o.join(","));
        expect(new Set(keys).size).toBe(4);
        expect(keys[p.correct]).toBe(p.answer.join(","));
      }
    }
  });
});
