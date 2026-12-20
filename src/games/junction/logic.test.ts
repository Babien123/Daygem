import { describe, expect, it } from "vitest";
import { binOf, createGems, distAt, GEMS, lengthOf, MIN_SPACING, needA, needB, placeOf, scoreDrop, SEGS, speedAt, timeAt } from "./logic";

describe("junction", () => {
  it("is deterministic", () => {
    expect(createGems("a")).toEqual(createGems("a"));
    expect(createGems("a")).not.toEqual(createGems("b"));
  });

  it("distance and time are inverse", () => {
    for (const ms of [0, 500, 12_345, 45_000]) expect(timeAt(distAt(ms))).toBeCloseTo(ms, 3);
    expect(speedAt(10_000)).toBeGreaterThan(speedAt(0));
  });

  it("spaces gems so each fork sees them at least ~0.4 s apart", () => {
    for (let s = 0; s < 40; s++) {
      const gems = createGems(`s${s}`);
      expect(gems.length).toBe(GEMS);
      for (let i = 1; i < gems.length; i++) {
        const gap = gems[i]!.spawnDist - gems[i - 1]!.spawnDist;
        expect(gap).toBeGreaterThanOrEqual(MIN_SPACING - 0.2);
        // Time between the two reaching fork A.
        const ta = timeAt(gems[i - 1]!.spawnDist + SEGS.entry.len);
        const tb = timeAt(gems[i]!.spawnDist + SEGS.entry.len);
        expect(tb - ta).toBeGreaterThan(400);
      }
      expect(gems[GEMS - 1]!.atMs).toBeLessThan(50_000);
      expect(new Set(gems.map((g) => g.color)).size).toBe(3);
    }
  });

  it("routes gems to the right bins", () => {
    for (const c of [0, 1, 2]) expect(binOf({ a: needA(c), b: needB(c) })).toBe(c);
    expect(binOf({ a: "L" })).toBe(0);
    expect(binOf({ a: "R", b: "L" })).toBe(1);
    expect(binOf({ a: "R", b: "R" })).toBe(2);
  });

  it("follows the rails continuously", () => {
    for (const r of [{ a: "L" as const }, { a: "R" as const, b: "L" as const }, { a: "R" as const, b: "R" as const }]) {
      const len = lengthOf(r);
      let prev = placeOf(0, r);
      for (let d = 0.5; d <= len; d += 0.5) {
        const p = placeOf(d, r);
        expect(Math.hypot(p[0] - prev[0], p[1] - prev[1])).toBeLessThan(0.6);
        prev = p;
      }
      expect(placeOf(len, r)[1]).toBeCloseTo(104, 5);
    }
  });

  it("scores drops with a combo", () => {
    expect(scoreDrop(1, 1, 0).points).toBe(100);
    expect(scoreDrop(1, 1, 5).points).toBe(150);
    expect(scoreDrop(1, 2, 5).points).toBe(0);
  });
});
