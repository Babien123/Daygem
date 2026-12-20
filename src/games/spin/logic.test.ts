import { describe, expect, it } from "vitest";
import { applyMoves, createBoards, moveCell, PLAN, scoreTap } from "./logic";

describe("spin", () => {
  it("moves cells like the board turns", () => {
    // 3×3: top left goes to top right on a quarter turn right, bottom left on a quarter turn left.
    expect(moveCell(0, 3, "cw")).toBe(2);
    expect(moveCell(0, 3, "ccw")).toBe(6);
    expect(moveCell(0, 3, "half")).toBe(8);
    expect(moveCell(0, 3, "flip")).toBe(2);
    expect(moveCell(3, 3, "cw")).toBe(1);
    expect(moveCell(4, 3, "cw")).toBe(4);
    // 4×4 row 1 col 0 (cell 4) → quarter right → row 0 col 2.
    expect(moveCell(4, 4, "cw")).toBe(2);
    for (let c = 0; c < 16; c++) {
      expect(applyMoves(c, 4, ["cw", "ccw"])).toBe(c);
      expect(applyMoves(c, 4, ["cw", "cw"])).toBe(moveCell(c, 4, "half"));
      expect(applyMoves(c, 4, ["flip", "flip"])).toBe(c);
    }
  });

  it("builds boards whose answers match the moves", () => {
    for (let n = 0; n < 50; n++) {
      const boards = createBoards(`s${n}`);
      expect(boards).toHaveLength(PLAN.length);
      boards.forEach((b, i) => {
        const spec = PLAN[i]!;
        expect(b.moves).toHaveLength(spec.moves.length);
        const items = b.cells.filter(Boolean);
        expect(items).toHaveLength(spec.items);
        expect(new Set(items.map((x) => x!.shape)).size).toBe(spec.items);
        expect(b.asks).toHaveLength(spec.asks);
        for (const a of b.asks) {
          expect(b.cells[a]).not.toBeNull();
          expect(b.map[a]).not.toBe(a);
          expect(b.after[b.map[a]!]).toEqual(b.cells[a]);
        }
        expect(new Set(b.map).size).toBe(b.size * b.size);
      });
    }
  });

  it("scores a find with a combo and a miss as zero", () => {
    const b = createBoards("x")[0]!;
    const a = b.asks[0]!;
    expect(scoreTap(b, a, b.map[a]!, 0).points).toBe(100);
    expect(scoreTap(b, a, b.map[a]!, 3).points).toBe(130);
    expect(scoreTap(b, a, a, 3).right).toBe(false);
  });
});
