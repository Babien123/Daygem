import { describe, expect, it } from "vitest";
import { createLegs, fits, hitPoints, LEG_GAP_MS, reelAt, reelLength } from "./logic";

describe("odometer", () => {
  it("rules", () => {
    expect(fits({ kind: "multiple", n: 7 }, 91)).toBe(true);
    expect(fits({ kind: "prime", n: 0 }, 91)).toBe(false);
    expect(fits({ kind: "prime", n: 0 }, 97)).toBe(true);
    expect(fits({ kind: "square", n: 0 }, 144)).toBe(true);
    expect(fits({ kind: "digitsum", n: 12 }, 309)).toBe(true);
    expect(fits({ kind: "palindrome", n: 0 }, 353)).toBe(true);
    expect(fits({ kind: "palindrome", n: 0 }, 7)).toBe(false);
  });

  it("legs are fair and hits match the rule", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (let s = 0; s < 40; s++) {
        const legs = createLegs(`s${s}`, d);
        expect(legs).toHaveLength(5);
        for (const l of legs) {
          expect(l.hits).toEqual(l.values.flatMap((v, i) => (fits(l.rule, v) ? [i] : [])));
          expect(l.hits.length).toBeGreaterThanOrEqual(3);
          expect(l.hits.length).toBeLessThanOrEqual(Math.ceil(l.values.length * 0.4));
          expect(l.values[1]! - l.values[0]!).toBe(l.step);
        }
        const total = reelLength(legs);
        expect(total).toBeGreaterThan(45_000);
        expect(total).toBeLessThan(65_000);
      }
    }
  });

  it("walks the reel", () => {
    const legs = createLegs("a");
    expect(reelAt(legs, 0)).toMatchObject({ leg: 0, index: -1 });
    expect(reelAt(legs, LEG_GAP_MS + 1)).toMatchObject({ leg: 0, index: 0 });
    expect(reelAt(legs, LEG_GAP_MS + legs[0]!.intervalMs * 2 + 5)).toMatchObject({ leg: 0, index: 2 });
    expect(reelAt(legs, reelLength(legs) + 1).done).toBe(true);
  });

  it("scores hits", () => {
    expect(hitPoints(0, 800, 0).points).toBe(160);
    expect(hitPoints(800, 800, 0).points).toBe(100);
    expect(hitPoints(0, 800, 5).points).toBe(240);
  });
});
