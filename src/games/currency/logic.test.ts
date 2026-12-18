import { describe, expect, it } from "vitest";
import { ENTRIES, NAMES } from "./data";
import { createRounds, ROUNDS, scoreAnswer } from "./logic";

describe("currency", () => {
  it("data is consistent", () => {
    expect(new Set(ENTRIES.map((e) => e.country)).size).toBe(ENTRIES.length);
    for (const e of ENTRIES) {
      expect(e.code).toMatch(/^[A-Z]{3}$/);
      if (e.trap) {
        const t = NAMES.find((n) => n.name === e.trap);
        expect(t, `${e.country} trap ${e.trap}`).toBeDefined();
        expect(t!.family).not.toBe(e.family);
      }
      // a name always belongs to one family
      expect(NAMES.find((n) => n.name === e.name)!.family).toBe(e.family);
      // a unique currency is used by one country in the list
      if (e.unique) expect(ENTRIES.filter((x) => x.name === e.name)).toHaveLength(1);
    }
  });
  it("rounds have four options of distinct families, one right answer", () => {
    for (let s = 0; s < 300; s++) {
      const rounds = createRounds(`s${s}`);
      expect(rounds).toHaveLength(ROUNDS);
      expect(new Set(rounds.map((r) => r.entry.country)).size).toBe(ROUNDS);
      expect(rounds.filter((r) => r.entry.family === "euro").length).toBeLessThanOrEqual(3);
      for (const r of rounds) {
        expect(new Set(r.options).size).toBe(4);
        expect(r.options.filter((o) => o === r.answer)).toHaveLength(1);
        if (r.reverse) {
          expect(r.entry.unique).toBe(true);
          for (const o of r.options) if (o !== r.answer) expect(ENTRIES.find((e) => e.country === o)!.name).not.toBe(r.entry.name);
        } else {
          const fams = r.options.map((o) => NAMES.find((n) => n.name === o)!.family);
          expect(new Set(fams).size).toBe(4);
          if (r.entry.trap) expect(r.options).toContain(r.entry.trap);
        }
      }
    }
  });
  it("scores speed and combo", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.answer, 500, 0).points).toBe(250);
    expect(scoreAnswer(r, "nope", 500, 3).points).toBe(0);
    expect(scoreAnswer(r, r.answer, 500, 5).points).toBe(375);
  });
});
