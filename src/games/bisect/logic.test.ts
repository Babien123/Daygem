import { describe, expect, it } from "vitest";
import { area, centroid, clipHalf, idealCut, lineInBox, split, type Pt } from "./geometry";
import { ACCURACY_MAX, createRounds, ROUNDS, scoreCut, smallerShare, SPEED, TARGETS } from "./logic";

const square: Pt[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

describe("bisect geometry", () => {
  it("measures and splits a square exactly", () => {
    expect(area(square)).toBe(100);
    expect(split(square, [5, -1], [5, 11]).leftShare).toBeCloseTo(0.5, 9);
    expect(split(square, [2, -1], [2, 11]).leftShare).toBeCloseTo(0.2, 9);
    // A diagonal halves it too.
    expect(split(square, [0, 0], [10, 10]).leftShare).toBeCloseTo(0.5, 9);
  });

  it("keeps area when clipping a concave shape", () => {
    // A U shape: cutting across both arms must still add up.
    const u: Pt[] = [
      [0, 0],
      [9, 0],
      [9, 9],
      [6, 9],
      [6, 3],
      [3, 3],
      [3, 9],
      [0, 9],
    ];
    const total = area(u);
    const top = area(clipHalf(u, [0, 6], [9, 6], true));
    const bottom = area(clipHalf(u, [0, 6], [9, 6], false));
    expect(top + bottom).toBeCloseTo(total, 9);
    expect(Math.min(top, bottom)).toBeCloseTo(18, 9); // two 3x3 arm tips
  });

  it("finds the centroid and clips lines to the board", () => {
    expect(centroid(square)).toEqual([5, 5]);
    expect(lineInBox([50, 10], [50, 20])).toEqual([
      [50, 0],
      [50, 100],
    ]);
    expect(lineInBox([-10, -10], [-10, -5])).toBeNull();
  });
});

describe("bisect rounds", () => {
  it("is deterministic, fits the board and asks for halves then thirds", () => {
    expect(createRounds("x")).toEqual(createRounds("x"));
    for (let s = 0; s < 100; s++) {
      const rounds = createRounds(`s${s}`);
      expect(rounds).toHaveLength(ROUNDS);
      rounds.forEach((r, i) => {
        expect(r.target).toBe(TARGETS[i]);
        for (const [x, y] of r.shape) {
          expect(x).toBeGreaterThanOrEqual(11);
          expect(x).toBeLessThanOrEqual(89);
          expect(y).toBeGreaterThanOrEqual(11);
          expect(y).toBeLessThanOrEqual(89);
        }
        expect(area(r.shape)).toBeGreaterThan(900);
      });
    }
  });

  it("can't be solved by cutting through the middle of the board", () => {
    let fooled = 0;
    for (let s = 0; s < 200; s++) {
      const r = createRounds(`m${s}`)[3]!;
      const share = Math.max(smallerShare(r.shape, [50, 0], [50, 100]), smallerShare(r.shape, [0, 50], [100, 50]));
      if (Math.abs(share - 0.5) < 0.01) fooled++;
    }
    expect(fooled / 200).toBeLessThan(0.25);
  });
});

describe("bisect scoring", () => {
  const rounds = createRounds("score");

  it("a perfect cut in any direction scores full accuracy", () => {
    for (const r of rounds) {
      for (const dir of [[1, 0], [0, 1], [1, 1], [1, -2]] as const) {
        const cut = idealCut(r.shape, [50, 50], [50 + dir[0] * 10, 50 + dir[1] * 10], r.target);
        const a = scoreCut(r, cut, 2500);
        expect(a.err).toBeLessThan(0.01);
        expect(a.accuracyPoints).toBe(ACCURACY_MAX);
        expect(a.speedPoints).toBe(SPEED.max);
      }
    }
  });

  it("drops off with error and gives nothing for a miss", () => {
    const r = rounds[0]!;
    const good = idealCut(r.shape, [50, 50], [60, 50], 0.5);
    const off = idealCut(r.shape, [50, 50], [60, 50], 0.45);
    expect(scoreCut(r, off, 5000).points).toBeLessThan(scoreCut(r, good, 5000).points * 0.5);
    expect(scoreCut(r, [[0, 1], [100, 1]], 3000).points).toBe(0);
    expect(scoreCut(r, null, 20000).points).toBe(0);
  });

  it("only builds a combo for close cuts", () => {
    const r = rounds[0]!;
    const good = idealCut(r.shape, [50, 50], [60, 50], 0.5);
    const off = idealCut(r.shape, [50, 50], [60, 50], 0.46);
    expect(scoreCut(r, good, 5000, 3).multiplier).toBe(1.3);
    expect(scoreCut(r, off, 5000, 3).multiplier).toBe(1);
  });
});
