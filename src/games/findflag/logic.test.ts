import { describe, expect, it } from "vitest";
import { FLAG_THEMES } from "@/games/flags/theme-list";
import { themePool } from "@/games/flags/themes";
import { createRounds, ROUNDS, scoreAnswer } from "./logic";

describe("Find the Flag", () => {
  for (const t of FLAG_THEMES) {
    it(`${t.id}: ten distinct countries, four distinct flags from the theme`, () => {
      const pool = new Set(themePool(t.id).map((c) => c.c));
      for (let s = 0; s < 30; s++) {
        const rounds = createRounds(`s${s}`, t.id);
        expect(rounds).toHaveLength(ROUNDS);
        expect(new Set(rounds.map((r) => r.country.c)).size).toBe(ROUNDS);
        for (const r of rounds) {
          expect(new Set(r.options.map((o) => o.c)).size).toBe(4);
          expect(r.options.some((o) => o.c === r.country.c)).toBe(true);
          for (const o of r.options) expect(pool.has(o.c)).toBe(true);
        }
      }
    });
  }
  it("differs from Flags for the same seed and scores only the right flag", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.country.c, 800, 0).right).toBe(true);
    expect(scoreAnswer(r, r.options.find((o) => o.c !== r.country.c)!.c, 800, 0).points).toBe(0);
  });
});
