import { describe, expect, it } from "vitest";
import { BARS_BEATS, createRounds, isInKey, ROUNDS, scoreAnswer } from "./logic";

describe("sour", () => {
  it("has exactly one out-of-key note, a semitone from what was meant", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (let s = 0; s < 60; s++) {
        const rounds = createRounds(`s${s}`, d);
        expect(rounds).toHaveLength(ROUNDS);
        for (const r of rounds) {
          const out = r.notes.map((n, i) => (isInKey(r.tonic, n.semi) ? -1 : i)).filter((i) => i >= 0);
          expect(out).toEqual([r.wrong]);
          expect(r.wrong).toBeGreaterThan(0);
          expect(Math.abs(r.notes[r.wrong]!.semi - r.rightSemi)).toBe(1);
          const total = r.notes.reduce((t, n) => t + n.dur, 0);
          expect(total).toBe(BARS_BEATS);
          for (const n of r.notes) expect(n.deg).toBeGreaterThanOrEqual(0), expect(n.deg).toBeLessThanOrEqual(9);
        }
      }
    }
  });

  it("only sours long notes early on normal", () => {
    for (let s = 0; s < 40; s++) {
      const r = createRounds(`e${s}`).slice(0, 3);
      for (const x of r) expect(x.notes[x.wrong]!.dur).toBeGreaterThanOrEqual(1);
    }
  });

  it("tunes get busier", () => {
    const r = createRounds("busy");
    expect(r[9]!.notes.length).toBeGreaterThan(r[0]!.notes.length);
  });

  it("scores", () => {
    expect(scoreAnswer(false, 100, 2).points).toBe(0);
    expect(scoreAnswer(true, 10_000, 0).points).toBe(100);
    expect(scoreAnswer(true, 450, 0).points).toBe(200);
  });
});
