import { describe, expect, it } from "vitest";
import { cellsOf, createRoutes, LENGTHS, LIVES, rewindOf, scoreRewind, SIZE } from "./logic";

describe("rewind", () => {
  it("builds in-bounds routes that never undo a hop", () => {
    for (const seed of ["a", "b", "daily:4", "q"]) {
      const routes = createRoutes(seed);
      expect(routes).toHaveLength(LENGTHS.length);
      routes.forEach((tries, i) => {
        expect(tries).toHaveLength(LIVES);
        for (const r of tries) {
          expect(r.moves).toHaveLength(LENGTHS[i]!);
          for (const [y, x] of r.cells) {
            expect(y).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThan(SIZE);
            expect(x).toBeGreaterThanOrEqual(0);
            expect(y).toBeLessThan(SIZE);
          }
          expect(r.cells[r.cells.length - 1]).not.toEqual(r.start);
        }
      });
    }
  });
  it("rewinding the moves walks back home", () => {
    const moves = ["up", "right", "right", "down"] as const;
    expect(rewindOf(moves)).toEqual(["up", "left", "left", "down"]);
    const there = cellsOf([2, 2], moves);
    const back = cellsOf(there[there.length - 1]!, rewindOf(moves));
    expect(back[back.length - 1]).toEqual([2, 2]);
    expect(back.reverse()).toEqual(there);
  });
  it("scores", () => {
    expect(scoreRewind(3, 99_999, 0).points).toBe(100);
    expect(scoreRewind(8, 99_999, 2).points).toBe(240);
    expect(scoreRewind(5, 1000, 0).points).toBeGreaterThan(140);
  });
});
