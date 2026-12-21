import { describe, expect, it } from "vitest";
import { createLineups, fits, fitsAll, ROUNDS } from "./logic";

describe("suspect", () => {
  it("is deterministic and seed dependent", () => {
    expect(createLineups("x")).toEqual(createLineups("x"));
    expect(createLineups("x")).not.toEqual(createLineups("y"));
  });

  it("always has exactly one person who fits the description", () => {
    for (let s = 0; s < 300; s++) {
      for (const l of createLineups(`s${s}`)) {
        const matching = l.people.map((p, i) => (fitsAll(p, l.clues) ? i : -1)).filter((i) => i >= 0);
        expect(matching).toEqual([l.answer]);
        expect(new Set(l.clues.map((c) => c.trait)).size).toBe(l.clues.length);
      }
    }
  }, 30_000);

  it("is full of near misses that break exactly one clue", () => {
    for (let s = 0; s < 50; s++) {
      for (const l of createLineups(`n${s}`)) {
        const near = l.people.filter((p) => l.clues.filter((c) => !fits(p, c)).length === 1).length;
        expect(near).toBeGreaterThanOrEqual(Math.floor(l.people.length * 0.4));
      }
    }
  });

  it("grows: bigger crowds, longer descriptions, no 'no' clues early", () => {
    const ls = createLineups("ramp");
    expect(ls).toHaveLength(ROUNDS);
    expect(ls[7]!.people.length).toBeGreaterThan(ls[0]!.people.length);
    expect(ls[7]!.clues.length).toBeGreaterThan(ls[0]!.clues.length);
    for (let s = 0; s < 100; s++) for (const l of createLineups(`e${s}`).slice(0, 3)) for (const c of l.clues) expect(c.text.startsWith("No")).toBe(false);
  });

  it("keeps people inside the scene", () => {
    for (const l of createLineups("pos")) for (const p of l.people) {
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(100);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(100);
    }
  });
});
