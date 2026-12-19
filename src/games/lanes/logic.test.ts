import { describe, expect, it } from "vitest";
import { barOutcomes, CATCH_MS, createChart, judge, multiplierFor, noteFor, notePoints } from "./logic";

describe("lanes", () => {
  it("writes a deterministic chart that sits on the eighth-note grid", () => {
    for (let k = 0; k < 20; k++) {
      for (const d of ["easy", "normal", "hard"] as const) {
        const c = createChart(`s${k}`, d);
        expect(createChart(`s${k}`, d)).toEqual(c);
        const eighth = c.beatMs / 2;
        for (const n of c.notes) {
          expect(n.lane).toBeGreaterThanOrEqual(0);
          expect(n.lane).toBeLessThan(c.lanes);
          const pos = n.t / eighth;
          expect(Math.abs(pos - Math.round(pos))).toBeLessThan(1e-6);
          expect(n.t).toBeGreaterThanOrEqual(c.beatMs * 4);
        }
        // Never two notes at the same time in the same lane.
        const keys = new Set(c.notes.map((n) => `${n.lane}@${n.t.toFixed(2)}`));
        expect(keys.size).toBe(c.notes.length);
        expect(c.notes.map((n) => n.i)).toEqual(c.notes.map((_, i) => i));
        expect(c.endMs).toBeGreaterThan(c.notes[c.notes.length - 1]!.t);
      }
    }
  });
  it("gets busier section by section", () => {
    const c = createChart("busy");
    const per = [0, 1, 2].map((sec) => c.notes.filter((n) => Math.floor(n.bar / 8) === sec).length);
    expect(per[1]).toBeGreaterThan(per[0]!);
    expect(per[2]).toBeGreaterThanOrEqual(per[1]!);
  });
  it("judges and scores taps", () => {
    expect(judge(0)).toBe("perfect");
    expect(judge(-50)).toBe("perfect");
    expect(judge(80)).toBe("good");
    expect(judge(-130)).toBe("miss");
    expect(notePoints("perfect", 0)).toBe(20);
    expect(notePoints("good", 0)).toBe(10);
    expect(notePoints("perfect", 40)).toBe(30);
    expect(multiplierFor(7)).toBe(1);
    expect(multiplierFor(8)).toBe(1.1);
    const c = createChart("tap");
    const n = c.notes[0]!;
    expect(noteFor(c.notes, new Set(), n.lane, n.t + 20)).toBe(0);
    expect(noteFor(c.notes, new Set([0]), n.lane, n.t + 20)).not.toBe(0);
    expect(noteFor(c.notes, new Set(), n.lane, n.t - CATCH_MS - 50)).toBe(-1);
  });
  it("reports one outcome per bar", () => {
    const c = createChart("bars");
    const all = c.notes.map((n) => ({ note: n.i, j: "perfect" as const, err: 0, points: 20 }));
    const r = barOutcomes(c, all);
    expect(r).toHaveLength(c.bars);
    expect(r.every((x) => x.quality === 1)).toBe(true);
    expect(barOutcomes(c, []).every((x) => x.points === 0)).toBe(true);
  });
});
