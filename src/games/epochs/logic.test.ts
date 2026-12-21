import { describe, expect, it } from "vitest";
import { PEOPLE } from "./data";
import { BOARDS, centuryOf, createBoards, FIRST_TRY, scoreBoard, SIZE, tilePoints } from "./logic";

describe("epochs", () => {
  it("has clean data", () => {
    expect(PEOPLE.length).toBeGreaterThanOrEqual(340);
    expect(new Set(PEOPLE.map((p) => p.name)).size).toBe(PEOPLE.length);
    for (const p of PEOPLE) {
      expect(p.born % 100, `${p.name} too close to a century line`).toBeGreaterThanOrEqual(3);
      expect(p.born % 100, `${p.name} too close to a century line`).toBeLessThanOrEqual(97);
      expect(p.born).toBeGreaterThanOrEqual(1400);
      expect(p.born).toBeLessThan(2000);
      expect(p.also ?? []).not.toContain(p.field);
    }
  });
  it("deals three boards where every name fits exactly one square", () => {
    for (let i = 0; i < 80; i++) {
      const boards = createBoards(`s${i}`);
      expect(boards).toHaveLength(BOARDS);
      const names = boards.flatMap((b) => b.tiles.map((t) => t.name));
      expect(new Set(names).size).toBe(names.length);
      for (const b of boards) {
        expect(new Set(b.fields).size).toBe(SIZE);
        expect(new Set(b.centuries).size).toBe(SIZE);
        expect(b.tiles).toHaveLength(SIZE * SIZE);
        expect(new Set(b.tiles.map((t) => `${t.row}-${t.col}`)).size).toBe(SIZE * SIZE);
        for (const t of b.tiles) {
          const p = PEOPLE.find((x) => x.name === t.name)!;
          const fits = b.fields.flatMap((f, row) => b.centuries.map((c, col) => ({ row, col, ok: (p.field === f || (p.also ?? []).includes(f)) && centuryOf(p.born) === c }))).filter((x) => x.ok);
          expect(fits, t.name).toEqual([{ row: t.row, col: t.col, ok: true }]);
        }
      }
      expect(boards[2]!.centuries[1]! - boards[2]!.centuries[0]!).toBe(100);
    }
  }, 30_000);
  it("scores tries and speed", () => {
    expect(tilePoints(1)).toBe(FIRST_TRY);
    expect(tilePoints(2)).toBe(20);
    expect(tilePoints(5)).toBe(5);
    const clean = scoreBoard(Array(9).fill(1), 10_000);
    expect(clean.points).toBe(9 * FIRST_TRY + 60);
    expect(clean.quality).toBe(1);
    const messy = scoreBoard([1, 1, 1, 1, 1, 1, 2, 2, 3], 200_000);
    expect(messy.misses).toBe(4);
    expect(messy.speed).toBe(0);
    expect(messy.points).toBe(6 * 40 + 2 * 20 + 5);
  });
});
