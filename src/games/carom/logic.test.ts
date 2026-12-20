import { describe, expect, it } from "vitest";
import { along, createRounds, pathLength, ROUNDS, scoreMark, snapToRail, trace, X0, X1, Y0, Y1 } from "./logic";

const onRail = ([x, y]: [number, number]) => Math.abs(x - X0) < 0.02 || Math.abs(x - X1) < 0.02 || Math.abs(y - Y0) < 0.02 || Math.abs(y - Y1) < 0.02;

describe("carom", () => {
  it("bounces like a mirror", () => {
    // 45 degrees down-right from (20, 20): hits the bottom rail at x = 20 + 48, then comes back up.
    const p = trace([20, 20], Math.PI / 4, 2);
    expect(p[1]![0]).toBeCloseTo(68);
    expect(p[1]![1]).toBeCloseTo(Y1);
    // ...and up-right again, reaching the top rail (56 up) before the right one (60 across).
    expect(p[2]![0]).toBeCloseTo(68 + (Y1 - Y0));
    expect(p[2]![1]).toBeCloseTo(Y0);
  });

  it("snaps taps to the nearest rail", () => {
    expect(snapToRail(X0 + 2, 40)).toEqual([X0, 40]);
    expect(snapToRail(60, Y1 + 5)).toEqual([60, Y1]);
    expect(snapToRail(X1 + 10, Y0 - 10)).toEqual([X1, Y0]);
  });

  it("deals ten clean shots that never graze a corner", () => {
    for (let s = 0; s < 80; s++) {
      const rs = createRounds(`c${s}`);
      expect(createRounds(`c${s}`)).toEqual(rs);
      expect(rs).toHaveLength(ROUNDS);
      for (const r of rs) {
        expect(r.path).toHaveLength(r.cushion + 1);
        for (const p of r.path.slice(1)) expect(onRail(p)).toBe(true);
        expect(pathLength(r.path)).toBeLessThan(340);
      }
      expect(rs.map((r) => r.cushion)).toEqual([1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
    }
  });

  it("rolls along the path and scores the final hit", () => {
    const r = createRounds("x")[6]!;
    const end = r.path.at(-1)!;
    expect(along(r.path, 1e6).p).toEqual(end);
    expect(along(r.path, 0).p).toEqual(r.ball);
    expect(scoreMark(r, end, 1000, 0).points).toBe(260);
    expect(scoreMark(r, [end[0] + 6, end[1]], 1000, 0).points).toBeLessThan(200);
    expect(scoreMark(r, null, 12000, 0).points).toBe(0);
  });
});
