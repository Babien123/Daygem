import { describe, expect, it } from "vitest";
import { createRounds, moveItem, orderAccuracy, ROUNDS, scoreRound } from "./logic";

describe("stairs", () => {
  it("draws distinct, well spaced notes in a jumbled order", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (let s = 0; s < 40; s++) {
        const rounds = createRounds(`s${s}`, d);
        expect(rounds).toHaveLength(ROUNDS);
        for (const r of rounds) {
          const sorted = r.answer.map((id) => r.tiles.find((t) => t.id === id)!.semi);
          for (let k = 1; k < sorted.length; k++) expect(sorted[k]! - sorted[k - 1]!).toBeGreaterThanOrEqual(r.minGap);
          expect(sorted[0]).toBeGreaterThanOrEqual(-9);
          expect(sorted[sorted.length - 1]).toBeLessThanOrEqual(10);
          expect(r.tiles.map((t) => t.id)).not.toEqual(r.answer);
          expect(new Set(r.tiles.map((t) => t.hue)).size).toBe(r.tiles.length);
          if (!r.mixed) expect(r.tiles.every((t) => t.voice === "soft")).toBe(true);
        }
      }
    }
  });

  it("ramps up on normal", () => {
    const r = createRounds("ramp");
    expect(r[0]!.tiles).toHaveLength(3);
    expect(r[6]!.tiles).toHaveLength(6);
    expect(r[0]!.mixed).toBe(false);
    expect(r[6]!.mixed).toBe(true);
  });

  it("measures order and moves tiles", () => {
    const [r] = createRounds("acc");
    expect(orderAccuracy(r!.answer, r!)).toBe(1);
    expect(orderAccuracy([...r!.answer].reverse(), r!)).toBe(0);
    expect(moveItem([1, 2, 3, 4], 0, 2)).toEqual([2, 3, 1, 4]);
    expect(moveItem([1, 2, 3, 4], 3, 0)).toEqual([4, 1, 2, 3]);
  });

  it("scores", () => {
    expect(scoreRound(1, 1000).points).toBe(150);
    expect(scoreRound(1, 100_000).points).toBe(125);
    expect(scoreRound(0.5, 1000).points).toBe(35);
    expect(scoreRound(0, 1000).points).toBe(0);
  });

  it("is deterministic", () => {
    expect(createRounds("x", "hard")).toEqual(createRounds("x", "hard"));
  });
});
