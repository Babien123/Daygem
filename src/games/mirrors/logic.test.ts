import { describe, expect, it } from "vitest";
import { BOARDS_BY, countSettings, createBoxes, hintSlot, isSolved, landed, MAX_LASERS, type Mirror, scoreBox, trace } from "./logic";

describe("mirrors", () => {
  it("traces beams through mirrors", () => {
    const g = new Uint8Array(9);
    // Empty 3×3: in at the top of column 1, out at the bottom of column 1.
    expect(trace(3, g, 1)).toEqual({ exit: 7, cells: [1, 4, 7] });
    // A "/" in the centre turns a downward beam to the left: out of the left side, row 1.
    g[4] = 1;
    expect(trace(3, g, 1).exit).toBe(3 * 3 + 1);
    // A "\" turns it right.
    g[4] = 2;
    expect(trace(3, g, 1).exit).toBe(3 + 1);
    // Beams are reversible.
    expect(trace(3, g, 3 + 1).exit).toBe(1);
  });
  it("makes boxes with exactly one working setting", () => {
    for (const d of ["easy", "normal", "hard"] as const)
      for (const seed of ["a", "b", "daily:9"]) {
        const boxes = createBoxes(seed, d);
        boxes.forEach((b, k) => {
          expect([b.size, b.slots.length]).toEqual(BOARDS_BY[d][k]);
          expect(b.lasers.length).toBeGreaterThanOrEqual(2);
          expect(b.lasers.length).toBeLessThanOrEqual(MAX_LASERS);
          expect(countSettings(b, 5)).toBe(1);
          expect(isSolved(b, b.solution)).toBe(true);
          // Ports are all different.
          const ends = b.lasers.flatMap((l) => [l.from, l.to]);
          expect(new Set(ends).size).toBe(ends.length);
        });
      }
  });
  it("needs every slot filled, and a hint names a wrong slot", () => {
    const b = createBoxes("a")[1]!;
    const empty = b.slots.map(() => 0 as Mirror);
    expect(isSolved(b, empty)).toBe(false);
    expect(hintSlot(b, empty)).toBe(0);
    const flipped = b.solution.map((m, i) => (i === 2 ? ((3 - m) as Mirror) : m));
    expect(isSolved(b, flipped)).toBe(false);
    expect(hintSlot(b, flipped)).toBe(2);
    expect(landed(b, b.solution).every(Boolean)).toBe(true);
  });
  it("scores", () => {
    const b = createBoxes("a")[0]!;
    expect(scoreBox(b, true, 5_000, 0).points).toBeGreaterThan(scoreBox(b, true, 200_000, 0).points);
    expect(scoreBox(b, false, 5_000, 0).points).toBe(0);
  });
});
