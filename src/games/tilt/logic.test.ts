import { describe, expect, it } from "vitest";
import { CELL, COLS, createBoard, DURATION, HR, pilot, ROWS, route, TiltSim } from "./logic";

const cellOf = (x: number, y: number): [number, number] => [Math.floor(x / CELL), Math.floor(y / CELL)];

describe("tilt", { timeout: 60_000 }, () => {
  it("builds the same board for the same seed", () => {
    expect(createBoard("a", 3)).toEqual(createBoard("a", 3));
    expect(createBoard("a", 3)).not.toEqual(createBoard("b", 3));
  });

  it("every hole can be reached from the start, and nothing overlaps", () => {
    for (const seed of ["a", "b", "c", "d", "e"]) {
      for (let n = 1; n <= 10; n++) {
        const b = createBoard(seed, n);
        expect(b.holes.length).toBeGreaterThanOrEqual(2);
        const all = [b.start, ...b.holes, ...b.pits];
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(Math.hypot(all[i]!.x - all[j]!.x, all[i]!.y - all[j]!.y)).toBeGreaterThan(HR * 1.5);
        for (const h of b.holes) {
          const path = route(b, cellOf(b.start.x, b.start.y), cellOf(h.x, h.y));
          expect(path[path.length - 1]).toEqual(cellOf(h.x, h.y));
        }
        for (const p of b.pits) expect(p.x > 9 && p.x < COLS * CELL - 9 && p.y > 9 && p.y < ROWS * CELL - 9).toBe(true);
      }
    }
  });

  it("stays still until you tilt, then rolls downhill", () => {
    const s = new TiltSim("x");
    const x0 = s.x;
    s.step(1);
    expect(s.x).toBe(x0);
    s.input(0, 1);
    s.step(0.3);
    expect(s.y).not.toBe(s.board.start.y);
  });

  it("a careful pilot clears several boards without falling much", () => {
    for (const seed of ["a", "b", "2026-12-20"]) {
      const s = new TiltSim(seed);
      s.input(0.1, 0);
      let t = 0;
      while (!s.over && t < DURATION + 5) {
        const [x, y] = pilot(s);
        s.input(x, y);
        s.step(1 / 30);
        t += 1 / 30;
      }
      expect(s.over).toBe(true);
      expect(s.boardsCleared).toBeGreaterThanOrEqual(4);
      expect(s.misses).toBeLessThan(5);
      expect(s.score).toBeGreaterThan(400);
      expect(s.score).toBeLessThan(2500);
    }
  });

  it("rolling into the wrong hole costs time and puts the marble back", () => {
    const s = new TiltSim("x");
    const wrong = s.board.holes[1]!;
    s.started = true;
    s.x = wrong.x + 0.5;
    s.y = wrong.y;
    const t0 = s.t;
    const ev = s.step(1 / 60);
    expect(ev.some((e) => e.kind === "lost")).toBe(true);
    expect(s.t - t0).toBeGreaterThan(1.9);
    for (let i = 0; i < 40; i++) s.step(1 / 60);
    expect(s.x).toBeCloseTo(s.board.start.x);
    expect(s.misses).toBe(1);
  });
});
