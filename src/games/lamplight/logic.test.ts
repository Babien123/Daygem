import { describe, expect, it } from "vitest";
import { BOARDS_BY, check, countSolutions, createBoards, EMPTY, hintCell, type Mark, orth, scoreBoard, sightLines, WALL } from "./logic";

describe("lamplight", () => {
  it("makes boards with exactly one solution", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "daily:3", "2026-12-19"]) {
        const boards = createBoards(seed, d);
        expect(boards.map((b) => b.size)).toEqual(BOARDS_BY[d].map(([n]) => n));
        for (const b of boards) {
          expect(countSolutions(b.size, b.cells, 5)).toBe(1);
          const marks = Array<Mark>(b.size ** 2).fill(0);
          b.lamps.forEach((l) => (marks[l] = 1));
          const ch = check(b, marks);
          expect(ch.solved).toBe(true);
          expect(ch.clash.size).toBe(0);
          b.lamps.forEach((l) => expect(b.cells[l]).toBe(EMPTY));
        }
      }
  });
  it("is deterministic", () => {
    expect(createBoards("q", "hard")).toEqual(createBoards("q", "hard"));
  });
  it("sees along rows and columns until a wall", () => {
    // 3×3 with a wall in the middle: the corner sees two cells along each edge.
    const cells = [EMPTY, EMPTY, EMPTY, EMPTY, WALL, EMPTY, EMPTY, EMPTY, EMPTY];
    expect(sightLines(3, cells)[0]!.sort()).toEqual([1, 2, 3, 6]);
    expect(sightLines(3, cells)[1]).toEqual([2, 0]);
    expect(orth(3, 4).sort()).toEqual([1, 3, 5, 7]);
  });
  it("counts a tiny puzzle right", () => {
    // 3×3 with a "4" in the middle: lamps on the four edge middles light everything, and that's the only way.
    const cells = [EMPTY, EMPTY, EMPTY, EMPTY, 4, EMPTY, EMPTY, EMPTY, EMPTY];
    expect(countSolutions(3, cells, 5)).toBe(1);
    // Without the number, corner pairs also work.
    expect(countSolutions(3, [EMPTY, EMPTY, EMPTY, EMPTY, WALL, EMPTY, EMPTY, EMPTY, EMPTY], 5)).toBeGreaterThan(1);
  });
  it("flags lamps that see each other, and hints fix them", () => {
    const b = createBoards("a")[0]!;
    const sight = sightLines(b.size, b.cells);
    const a = b.lamps[0]!;
    const other = sight[a]![0]!;
    const marks = Array<Mark>(b.size ** 2).fill(0);
    marks[a] = 1;
    marks[other] = 1;
    expect(check(b, marks).clash.has(a)).toBe(true);
    expect(hintCell(b, marks)).toBe(other);
  });
  it("scores", () => {
    const b = createBoards("a")[1]!;
    expect(scoreBoard(b, true, 10_000, 0).points).toBeGreaterThan(scoreBoard(b, true, 300_000, 0).points);
    expect(scoreBoard(b, true, 10_000, 1).points).toBe(scoreBoard(b, true, 10_000, 0).points - 60);
    expect(scoreBoard(b, false, 10_000, 0).points).toBe(0);
  });
});
