import { describe, expect, it } from "vitest";
import { COUNTRIES } from "./data";
import { createRounds, ROUNDS, scoreAnswer } from "./logic";

describe("capitals", () => {
  it("data has unique countries and capitals", () => {
    expect(new Set(COUNTRIES.map((c) => c.name)).size).toBe(COUNTRIES.length);
    expect(new Set(COUNTRIES.map((c) => c.capital)).size).toBe(COUNTRIES.length);
    for (const c of COUNTRIES) if (c.trap) expect(COUNTRIES.some((x) => x.capital === c.trap)).toBe(false);
  });
  it("rounds have four distinct options with one right answer, no repeats", () => {
    for (let s = 0; s < 200; s++) {
      const r = createRounds(`s${s}`);
      expect(r).toHaveLength(ROUNDS);
      expect(new Set(r.map((x) => x.country.name)).size).toBe(ROUNDS);
      for (const x of r) {
        expect(new Set(x.options).size).toBe(4);
        expect(x.options).toContain(x.country.capital);
        if (x.country.trap) expect(x.options).toContain(x.country.trap);
      }
    }
  });
  it("scores right answers with speed and combo", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.country.capital, 500, 0).points).toBe(250);
    expect(scoreAnswer(r, "Nowhere", 500, 3).points).toBe(0);
    expect(scoreAnswer(r, r.country.capital, 500, 5).points).toBe(375);
  });
});
