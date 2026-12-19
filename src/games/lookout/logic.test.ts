import { describe, expect, it } from "vitest";
import { crowdFor, createRounds, nearFor, scoreFind } from "./logic";

describe("lookout", () => {
  it("has exactly one exact match per round", () => {
    for (let s = 0; s < 40; s++) {
      for (const r of createRounds(`l${s}`)) {
        const hits = r.spots.filter((x) => x.shape === r.target.shape && x.color === r.target.color && x.mark === r.target.mark);
        expect(hits).toHaveLength(1);
        expect(r.spots[r.answer]).toBe(hits[0]);
        for (const sp of r.spots) {
          expect(sp.x).toBeGreaterThan(0);
          expect(sp.x).toBeLessThan(100);
          expect(sp.y).toBeGreaterThan(0);
          expect(sp.y).toBeLessThan(100);
        }
      }
    }
  });
  it("is deterministic and gets harder", () => {
    expect(createRounds("a")).toEqual(createRounds("a"));
    expect(crowdFor(10)).toBeGreaterThan(crowdFor(0));
    expect(nearFor(10)).toBeGreaterThan(nearFor(0));
    expect(crowdFor(100)).toBeLessThanOrEqual(36);
  });
  it("pays for speed and combos", () => {
    expect(scoreFind(800, 0).points).toBeGreaterThan(scoreFind(5000, 0).points);
    expect(scoreFind(800, 5).points).toBeGreaterThan(scoreFind(800, 0).points);
  });
});
