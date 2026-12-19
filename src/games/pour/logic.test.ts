import { describe, expect, it } from "vitest";
import { createRounds, levelOf, ROUNDS, scorePour, volumeAt, volumeTable } from "./logic";

describe("pour", () => {
  it("deals eight glasses, deterministically, with sane targets", () => {
    for (let s = 0; s < 40; s++) {
      const r = createRounds(`p${s}`);
      expect(createRounds(`p${s}`)).toEqual(r);
      expect(r).toHaveLength(ROUNDS);
      for (const x of r) {
        expect(x.goal).toBeGreaterThan(0.15);
        expect(x.goal).toBeLessThan(0.95);
        expect(x.holdMs).toBeGreaterThan(300);
        expect(x.holdMs).toBeLessThan(x.fillMs);
      }
      expect(r.slice(0, 5).every((x) => x.target.kind === "line")).toBe(true);
      expect(r.slice(5).every((x) => x.target.kind === "volume")).toBe(true);
    }
  });
  it("half a cone by volume is far above half its height", () => {
    const t = volumeTable("cone");
    expect(levelOf(t, t.at(-1)! / 2)).toBeGreaterThan(0.75);
  });
  it("level and volume round-trip", () => {
    const t = volumeTable("vase");
    for (const l of [0.1, 0.33, 0.5, 0.8]) expect(levelOf(t, volumeAt(t, l))).toBeCloseTo(l, 3);
  });
  it("scores by closeness and zeroes a spill", () => {
    const r = createRounds("x")[0]!;
    expect(scorePour(r, r.holdMs, 0).tier).toBe("perfect");
    expect(scorePour(r, r.holdMs, 0).points).toBe(200);
    expect(scorePour(r, r.holdMs * 1.05, 0).points).toBeLessThan(200);
    const spill = scorePour(r, r.fillMs * 1.1, 3);
    expect(spill.spilled).toBe(true);
    expect(spill.points).toBe(0);
    expect(scorePour(r, r.holdMs, 4).points).toBe(280);
  });
});
