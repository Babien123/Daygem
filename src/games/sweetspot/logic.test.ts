import { describe, expect, it } from "vitest";
import { createRounds, needleAt, ROUNDS, scoreStop } from "./logic";

describe("sweet spot", () => {
  it("narrows the zone and speeds up the needle", () => {
    const r = createRounds("a");
    expect(r).toHaveLength(ROUNDS);
    expect(createRounds("a")).toEqual(r);
    for (let i = 1; i < ROUNDS; i++) {
      expect(r[i]!.width).toBeLessThanOrEqual(r[i - 1]!.width);
      expect(r[i]!.speed).toBeGreaterThan(r[i - 1]!.speed);
    }
    for (const x of r) {
      expect(x.center - x.width / 2).toBeGreaterThan(0);
      expect(x.center + x.width / 2).toBeLessThan(100);
    }
  });
  it("sweeps and bounces", () => {
    expect(needleAt(0, 1)).toBe(0);
    expect(needleAt(500, 1)).toBeCloseTo(50);
    expect(needleAt(1000, 1)).toBeCloseTo(100);
    expect(needleAt(1500, 1)).toBeCloseTo(50);
    expect(needleAt(2000, 1)).toBeCloseTo(0);
  });
  it("pays most at the centre", () => {
    const r = { center: 50, width: 20, speed: 1 };
    expect(scoreStop(r, 50.5, 0)).toMatchObject({ perfect: true, points: 300 });
    expect(scoreStop(r, 59.9, 0).points).toBeGreaterThanOrEqual(60);
    expect(scoreStop(r, 55, 0).points).toBeGreaterThan(scoreStop(r, 58, 0).points);
    expect(scoreStop(r, 61, 0)).toMatchObject({ hit: false, points: 0 });
    expect(scoreStop(r, null, 3).points).toBe(0);
    expect(scoreStop(r, 50, 5).points).toBe(450);
  });
});
