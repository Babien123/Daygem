import { describe, expect, it } from "vitest";
import { clicksToHome, createDials, mod, PLAN, ROUNDS, rowOk, rowsAt, scoreRound, solved } from "./logic";

describe("dials", () => {
  it("builds solvable, scrambled locks", () => {
    for (let s = 0; s < 120; s++) {
      const rounds = createDials(`s${s}`);
      expect(rounds.length).toBe(ROUNDS);
      expect(new Set(rounds.flatMap((r) => r.words)).size).toBe(ROUNDS * 3);
      rounds.forEach((r, i) => {
        expect(r.rings.length).toBe(PLAN[i]!.dials);
        for (const ring of r.rings) {
          expect(ring.length).toBe(PLAN[i]!.ring);
          expect(new Set(ring.slice(3)).size).toBe(ring.length - 3);
        }
        expect(rowsAt(r.rings, r.rings.map(() => 0))).toEqual(r.words);
        expect(solved(r.rings, r.rings.map(() => 0))).toBe(true);
        expect(solved(r.rings, r.start)).toBe(false);
        expect(clicksToHome(r.rings, r.start)).toBeGreaterThan(0);
      });
    }
  }, 60_000);
  it("turns wrap both ways", () => {
    const rings = ["CBA", "AOX", "TGY"];
    expect(mod(-1, 4)).toBe(3);
    expect(rowsAt(rings, [0, 0, 0])).toEqual(["CAT", "BOG", "AXY"]);
    expect(rowsAt(rings, [3, -3, 6])).toEqual(["CAT", "BOG", "AXY"]);
    expect(rowsAt(rings, [1, 0, 0])[0]).toBe("BAT");
    expect(clicksToHome(["ABCDE", "ABCD"], [4, 2])).toBe(1 + 2);
    expect(rowOk("STAR")).toBe(true);
    expect(rowOk("QZXV")).toBe(false);
  });
  it("scores", () => {
    expect(scoreRound(false, 1000, 3, []).points).toBe(0);
    expect(scoreRound(true, 1000, 0, []).points).toBe(200);
    expect(scoreRound(true, 90_000, 0, []).points).toBe(100);
    expect(scoreRound(true, 90_000, 5, []).points).toBe(150);
  });
});
