import { describe, expect, it } from "vitest";
import { createRounds, LAYERS, listenMs, ROUNDS, scoreAnswer, STEPS } from "./logic";

describe("dropout", () => {
  it("builds ten rounds with the missing layer inside the groove", () => {
    for (const d of ["easy", "normal", "hard"] as const) {
      for (let s = 0; s < 40; s++) {
        const rounds = createRounds(`t${s}`, d);
        expect(rounds).toHaveLength(ROUNDS);
        for (const r of rounds) {
          expect(r.layers).toContain(r.missing);
          expect(new Set(r.layers).size).toBe(r.layers.length);
          // layers come in the fixed display order
          expect(r.layers).toEqual(LAYERS.filter((l) => r.layers.includes(l)));
          for (const l of r.layers) {
            expect(r.hits[l].length).toBeGreaterThan(0);
            for (const h of r.hits[l]) expect(h.step).toBeGreaterThanOrEqual(0), expect(h.step).toBeLessThan(STEPS);
          }
        }
      }
    }
  });

  it("grows from three layers to six on normal, and keeps look-alikes apart early", () => {
    const r = createRounds("grow");
    expect(r[0]!.layers).toHaveLength(3);
    expect(r[9]!.layers).toHaveLength(6);
    for (let s = 0; s < 50; s++) {
      const first = createRounds(`a${s}`)[0]!.layers;
      expect(first.includes("snare") && first.includes("clap")).toBe(false);
      expect(first.includes("keys") && first.includes("pad")).toBe(false);
      expect(first.some((l) => ["kick", "snare", "clap", "hats"].includes(l))).toBe(true);
    }
  });

  it("spreads the missing instrument around", () => {
    const seen = new Set<string>();
    for (let s = 0; s < 30; s++) for (const r of createRounds(`m${s}`)) seen.add(r.missing);
    expect(seen.size).toBe(LAYERS.length);
  });

  it("is deterministic and the listen is a sensible length", () => {
    expect(createRounds("x")).toEqual(createRounds("x"));
    for (const r of createRounds("len", "hard")) expect(listenMs(r.bpm)).toBeLessThan(10_000);
  });

  it("scores right answers, more for busier grooves", () => {
    expect(scoreAnswer(false, 500, 3, 6).points).toBe(0);
    const slow3 = scoreAnswer(true, 20_000, 0, 3);
    expect(slow3.points).toBe(100);
    expect(scoreAnswer(true, 20_000, 0, 6).points).toBe(145);
    expect(scoreAnswer(true, 600, 0, 3).points).toBe(200);
    expect(scoreAnswer(true, 20_000, 5, 3).points).toBe(150);
  });
});
