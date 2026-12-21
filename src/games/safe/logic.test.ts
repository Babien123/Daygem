import { describe, expect, it } from "vitest";
import { createSafes, dist, opens, PLAN, scoreStop, TICKS, travelBetween } from "./logic";

describe("safe", () => {
  it("builds combinations that are spread out and replay from 0", () => {
    for (let n = 0; n < 40; n++) {
      const safes = createSafes(`seed${n}`);
      expect(safes).toHaveLength(PLAN.length);
      safes.forEach((v, i) => {
        expect(v.stops).toHaveLength(PLAN[i]!.stops);
        let at = 0;
        v.stops.forEach((t, k) => {
          expect(t).toBeGreaterThanOrEqual(0);
          expect(t).toBeLessThan(TICKS);
          expect(v.dirs[k]).toBe(k % 2 === 0 ? 1 : -1);
          expect(v.travel[k]).toBe(travelBetween(at, t, v.dirs[k]!));
          // Replaying the turn lands exactly on the stop.
          const land = (((at - v.dirs[k]! * v.travel[k]!) % TICKS) + TICKS) % TICKS;
          expect(land).toBe(t);
          at = t;
        });
        for (let a = 0; a < v.stops.length; a++) for (let b = a + 1; b < v.stops.length; b++) expect(dist(v.stops[a]!, v.stops[b]!)).toBeGreaterThanOrEqual(6);
      });
    }
  });

  it("measures distance around the dial", () => {
    expect(dist(1, 59)).toBe(2);
    expect(dist(30, 0)).toBe(30);
    expect(travelBetween(10, 5, 1)).toBe(5);
    expect(travelBetween(10, 5, -1)).toBe(55);
  });

  it("pays by closeness, keeps the combo only for near hits", () => {
    expect(scoreStop(20, 20, 0)).toMatchObject({ points: 100, close: true, off: 0 });
    expect(scoreStop(20, 21, 2)).toMatchObject({ points: 90, close: true, off: 1 });
    expect(scoreStop(20, 22, 4)).toMatchObject({ points: 45, close: false, multiplier: 1 });
    expect(scoreStop(0, 57, 0)).toMatchObject({ points: 20, off: 3 });
    expect(scoreStop(0, 50, 0)).toMatchObject({ points: 0, quality: 0 });
    expect(opens([scoreStop(5, 5, 0), scoreStop(9, 10, 1)])).toBe(true);
    expect(opens([scoreStop(5, 5, 0), scoreStop(9, 11, 1)])).toBe(false);
  });
});
