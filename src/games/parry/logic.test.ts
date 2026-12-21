import { describe, expect, it } from "vitest";
import { createStrikes, FEINT_LEAD_MS, gradeOf, MIN_GAP_MS, reachAt, REAL_STRIKES, scoreBlock } from "./logic";

describe("parry", () => {
  it("is deterministic", () => {
    expect(createStrikes("x")).toEqual(createStrikes("x"));
    expect(createStrikes("x")).not.toEqual(createStrikes("y"));
  });

  it("has the right number of real blades, impacts apart and in order", () => {
    for (let s = 0; s < 50; s++) {
      const st = createStrikes(`s${s}`);
      expect(st.filter((x) => !x.feint).length).toBe(REAL_STRIKES);
      expect(st[0]!.spawnMs).toBeGreaterThan(0);
      for (let i = 1; i < st.length; i++) expect(st[i]!.impactMs - st[i - 1]!.impactMs).toBeGreaterThanOrEqual(MIN_GAP_MS);
      for (const x of st) {
        expect(x.impactMs).toBe(x.spawnMs + x.windupMs + x.travelMs);
        if (x.feint) expect(x.impactMs - x.retreatMs).toBeGreaterThanOrEqual(FEINT_LEAD_MS);
      }
    }
  });

  it("never has two blades from one side in flight at once", () => {
    for (let s = 0; s < 50; s++) {
      const st = createStrikes(`o${s}`);
      for (const a of st)
        for (const b of st) if (a.index < b.index && a.dir === b.dir) expect(b.spawnMs >= a.impactMs || a.spawnMs >= b.impactMs, `seed o${s} ${a.index}/${b.index}`).toBe(true);
    }
  });

  it("has feints and doubles", () => {
    const all = Array.from({ length: 20 }, (_, i) => createStrikes(`f${i}`));
    expect(all.some((st) => st.some((x) => x.feint))).toBe(true);
    expect(all.some((st) => st.some((x, i) => i > 0 && x.impactMs - st[i - 1]!.impactMs < MIN_GAP_MS + 150 && x.dir !== st[i - 1]!.dir))).toBe(true);
  });

  it("grades presses", () => {
    expect(gradeOf(0)).toBe("perfect");
    expect(gradeOf(-80)).toBe("great");
    expect(gradeOf(150)).toBe("good");
    expect(gradeOf(-200)).toBe("early");
    expect(gradeOf(200)).toBe("late");
    expect(scoreBlock("perfect", 0, 0).points).toBe(100);
    expect(scoreBlock("perfect", 0, 5).points).toBe(150);
    expect(scoreBlock("good", 150, 2).points).toBe(48);
    expect(scoreBlock("feinted", null, 4).points).toBe(0);
  });

  it("flies at constant speed and feints pull back", () => {
    const st = createStrikes("r");
    const real = st.find((x) => !x.feint)!;
    expect(reachAt(real, real.spawnMs)).toBe(1);
    expect(reachAt(real, real.impactMs)).toBe(0);
    expect(reachAt(real, real.spawnMs + real.windupMs + real.travelMs / 2)).toBeCloseTo(0.5, 5);
    const f = createStrikes("feints").find((x) => x.feint) ?? Array.from({ length: 30 }, (_, i) => createStrikes(`ff${i}`)).flat().find((x) => x.feint)!;
    expect(reachAt(f, f.impactMs)).toBeGreaterThan(reachAt(f, f.retreatMs) - 1e-9);
    expect(reachAt(f, f.retreatMs)).toBeGreaterThan(0.2);
  });
});
