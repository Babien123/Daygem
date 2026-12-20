import { describe, expect, it } from "vitest";
import { createRounds, extent, factorLabel, MAX_BOX, multipleOf, nudge, polyArea, ROUNDS, scoreMark, unitShape } from "./logic";

describe("swell", () => {
  it("unit shapes have area 1 whatever the turn", () => {
    for (const k of ["circle", "square", "triangle", "hexagon", "star", "bar"] as const) {
      expect(polyArea(unitShape(k, 0.3))).toBeCloseTo(1, 6);
    }
  });

  it("builds eight fair rounds", () => {
    for (const seed of ["a", "b", "2026-12-20", "zz"]) {
      const rounds = createRounds(seed);
      expect(rounds).toHaveLength(ROUNDS);
      for (const r of rounds) {
        expect(multipleOf(r, r.targetScale)).toBeCloseTo(r.factor, 1);
        // The answer is inside the range and the start is clearly away from it.
        expect(r.targetScale).toBeGreaterThan(r.minScale);
        expect(r.targetScale).toBeLessThan(r.maxScale);
        const startOff = Math.abs(Math.log((r.startScale / r.targetScale) ** 2));
        expect(startOff).toBeGreaterThan(0.4);
        // Both shapes fit their side of the board.
        expect(extent(unitShape(r.refKind, r.refRot)) * r.refScale).toBeLessThanOrEqual(36.01);
        expect(extent(unitShape(r.youKind, r.youRot)) * r.targetScale).toBeLessThanOrEqual(44.01);
        expect(extent(unitShape(r.youKind, r.youRot)) * r.maxScale).toBeCloseTo(MAX_BOX, 0);
      }
      // Some rounds compare two different shapes.
      expect(rounds.some((r) => r.refKind !== r.youKind)).toBe(true);
    }
  });

  it("is deterministic", () => {
    expect(createRounds("x")).toEqual(createRounds("x"));
  });

  it("scores area error the same both ways", () => {
    const r = createRounds("s")[0]!;
    const exact = scoreMark(r, r.targetScale, 3000, 0);
    expect(exact.tier).toBe("perfect");
    expect(exact.points).toBeGreaterThan(200);
    const big = scoreMark(r, r.targetScale * Math.sqrt(1.2), 3000, 0);
    const small = scoreMark(r, r.targetScale * Math.sqrt(1 / 1.2), 3000, 0);
    expect(big.accuracy).toBe(small.accuracy);
    expect(big.pct).toBeCloseTo(20, 0);
    expect(small.pct).toBeLessThan(0);
    // The classic mistake: making it twice as WIDE instead of twice the area.
    const r2 = createRounds("s").find((x) => x.factor === 2)!;
    expect(scoreMark(r2, r2.refScale * 2, 3000, 0).accuracy).toBe(0);
    const none = scoreMark(r, null, 0, 3);
    expect(none.points).toBe(0);
    expect(none.kept).toBe(false);
  });

  it("nudges in small area steps and labels factors", () => {
    const r = createRounds("n")[1]!;
    expect((nudge(r, 10, 1) / 10) ** 2).toBeCloseTo(1.02, 5);
    expect(nudge(r, r.maxScale, 1)).toBe(r.maxScale);
    expect(factorLabel(0.5)).toBe("½");
    expect(factorLabel(3)).toBe("3×");
  });
});
