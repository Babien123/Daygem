import { describe, expect, it } from "vitest";
import { apply, changeAtMs, createRounds, DRUMS, firstDifference, giveUpMs, judgeTap, ROUNDS, STEPS } from "./logic";

describe("oddbeat", () => {
  it("always changes exactly one hit, after a couple of clean bars", () => {
    for (let s = 0; s < 80; s++) {
      const rs = createRounds(`o${s}`);
      expect(createRounds(`o${s}`)).toEqual(rs);
      expect(rs).toHaveLength(ROUNDS);
      for (const r of rs) {
        expect(r.changeStep).toBeGreaterThanOrEqual(0);
        expect(r.changeStep).toBeLessThan(STEPS);
        expect(r.changeBar).toBeGreaterThanOrEqual(2);
        let diff = 0;
        for (const d of DRUMS) {
          for (let k = 0; k < STEPS; k++) if (r.before[d].includes(k) !== r.after[d].includes(k)) diff++;
          expect(new Set(r.after[d]).size).toBe(r.after[d].length);
          for (const k of r.after[d]) expect(k >= 0 && k < STEPS).toBe(true);
        }
        expect(diff).toBe(r.mutation.kind === "move" ? 2 : 1);
        // Beat one always keeps its kick, so the loop stays anchored.
        expect(r.after.kick).toContain(0);
      }
    }
  });
  it("finds the first difference", () => {
    const p = { kick: [0, 8], snare: [4, 12], hat: [0, 2] };
    const m = apply(p, { drum: "kick", kind: "move", from: 8, to: 7 });
    expect(m.kick).toEqual([0, 7]);
    expect(firstDifference(p, m)).toBe(7);
  });
  it("judges catches, guesses and misses", () => {
    const r = createRounds("j")[0]!;
    const at = changeAtMs(r);
    expect(judgeTap(r, at - 500, 0).outcome).toBe("early");
    expect(judgeTap(r, at + 30, 0).outcome).toBe("early");
    const fast = judgeTap(r, at + 250, 0);
    expect(fast.outcome).toBe("caught");
    expect(fast.points).toBe(250);
    expect(judgeTap(r, at + 5000, 5).points).toBe(150);
    expect(judgeTap(r, null, 0).outcome).toBe("missed");
    expect(giveUpMs(r)).toBeGreaterThan(at);
  });
});
