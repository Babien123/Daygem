import { describe, expect, it } from "vitest";
import { IDENTITY, SOUTH, EAST, UP } from "@/games/kit/spatial-cube";
import { bestFor, BOARDS, createBoards, type Die, faceOf, PLANS, scoreBoard, step, topOf } from "./logic";

describe("roll", () => {
  const none = new Set<number>();
  it("rolls like a real die", () => {
    const d: Die = { x: 1, y: 1, r: IDENTITY };
    expect(topOf(d.r)).toBe(1);
    expect(faceOf(d.r, SOUTH)).toBe(2);
    expect(faceOf(d.r, EAST)).toBe(3);
    // Rolling east brings the west face (4) up; rolling south brings the north face (5) up.
    expect(topOf(step(d, "east", 3, none)!.r)).toBe(4);
    expect(topOf(step(d, "south", 3, none)!.r)).toBe(5);
    expect(topOf(step(d, "west", 3, none)!.r)).toBe(3);
    expect(topOf(step(d, "north", 3, none)!.r)).toBe(2);
    // Four rolls the same way bring it back; walls and edges stop it.
    let e: Die = d;
    for (let k = 0; k < 4; k++) e = step({ ...e, x: 1 }, "east", 9, none)!;
    expect(e.r).toEqual(IDENTITY);
    expect(step(d, "east", 3, new Set([5]))).toBeNull();
    expect(step({ x: 0, y: 0, r: IDENTITY }, "north", 3, none)).toBeNull();
    // Opposite faces add to seven, from any orientation.
    let f: Die = d;
    for (const dir of ["east", "south", "south", "west", "north"] as const) {
      f = step({ ...f, x: 1, y: 1 }, dir, 3, none)!;
      expect(topOf(f.r) + faceOf(f.r, [0, 0, -1])).toBe(7);
      expect(faceOf(f.r, UP)).toBe(topOf(f.r));
    }
  });
  it("boards are solvable at par, and the stored solution works", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (let s = 0; s < 15; s++) {
        const boards = createBoards(`s${s}`, d);
        expect(boards).toHaveLength(BOARDS);
        boards.forEach((b, i) => {
          expect(b.n).toBe(PLANS[d][i]!.n);
          const walls = new Set(b.walls);
          expect(walls.has(b.gem)).toBe(false);
          expect(bestFor(b.start, b.n, walls, b.gem, b.want)).toBe(b.par);
          let die = b.start;
          for (const m of b.solution) die = step(die, m, b.n, walls)!;
          expect(die.y * b.n + die.x).toBe(b.gem);
          expect(topOf(die.r)).toBe(b.want);
          expect(b.par).toBeGreaterThanOrEqual(PLANS[d][i]!.par[0]);
          expect(b.par).toBeLessThanOrEqual(PLANS[d][i]!.par[1]);
        });
      }
  });
  it("scores", () => {
    const b = createBoards("x")[0]!;
    expect(scoreBoard(b, true, b.par, 0, 0).points).toBe(300);
    expect(scoreBoard(b, true, b.par + 2, b.ms, 0).points).toBe(150);
    expect(scoreBoard(b, false, 3, b.ms, 4).points).toBe(0);
  });
});
