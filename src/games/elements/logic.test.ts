import { describe, expect, it } from "vitest";
import { ELEMENTS } from "./data";
import { createRounds, ROUNDS, scoreAnswer } from "./logic";

describe("elements", () => {
  it("data is unique and traps are never the real symbol", () => {
    expect(new Set(ELEMENTS.map((e) => e.name)).size).toBe(ELEMENTS.length);
    expect(new Set(ELEMENTS.map((e) => e.symbol)).size).toBe(ELEMENTS.length);
    expect(new Set(ELEMENTS.map((e) => e.number)).size).toBe(ELEMENTS.length);
    for (const e of ELEMENTS) {
      expect(e.traps).not.toContain(e.symbol);
      expect(e.symbol).toMatch(/^[A-Z][a-z]?$/);
    }
    for (const t of [1, 2, 3]) expect(ELEMENTS.filter((e) => e.tier === t).length).toBeGreaterThanOrEqual(8);
  });
  it("rounds have four distinct options with exactly one right", () => {
    for (let s = 0; s < 300; s++) {
      const r = createRounds(`s${s}`);
      expect(r).toHaveLength(ROUNDS);
      expect(new Set(r.map((x) => x.element.name)).size).toBe(ROUNDS);
      for (const x of r) {
        expect(new Set(x.options).size).toBe(4);
        expect(x.options.filter((o) => o === x.answer)).toHaveLength(1);
        expect(x.answer).toBe(x.ask === "name" ? x.element.symbol : x.element.name);
      }
      expect(r.filter((x) => x.ask === "symbol")).toHaveLength(4);
    }
  });
  it("scores right answers with speed and combo", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.answer, 500, 0).points).toBe(250);
    expect(scoreAnswer(r, "Qq", 500, 3).points).toBe(0);
    expect(scoreAnswer(r, r.answer, 500, 5).points).toBe(375);
  });
});
