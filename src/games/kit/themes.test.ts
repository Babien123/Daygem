import { describe, expect, it } from "vitest";
import { CAPITAL_THEMES } from "@/games/capitals/themes";
import { createRounds as capitals } from "@/games/capitals/logic";
import { SHAPE_THEMES } from "@/games/kit/shape-theme-list";
import { inShapeTheme } from "@/games/kit/shape-themes";
import { COUNTRIES } from "@/games/landmass/logic";
import { createRounds as outline } from "@/games/outline/logic";
import { createDeck as shapeRush } from "@/games/shaperush/logic";
import { COUNTRIES as CAPITAL_COUNTRIES } from "@/games/capitals/data";

/** Themes added to existing games must never change the daily (World) content. */
describe("themes in Outline, Shape Rush and Capitals", () => {
  it("World is exactly the old daily content", () => {
    for (const seed of ["daily:1", "daily:42", "practice:x"]) {
      expect(outline(seed, "world")).toEqual(outline(seed));
      expect(shapeRush(seed, "world")).toEqual(shapeRush(seed));
      expect(capitals(seed, "world")).toEqual(capitals(seed));
    }
  });

  for (const t of SHAPE_THEMES.filter((x) => x.id !== "world")) {
    it(`shapes ${t.id}: every country and option is in the theme`, () => {
      const pool = COUNTRIES.filter((c) => inShapeTheme(c.name, t.id));
      expect(pool.length, t.id).toBeGreaterThanOrEqual(12);
      for (let s = 0; s < 30; s++) {
        const rounds = outline(`s${s}`, t.id);
        expect(new Set(rounds.map((r) => r.country.name)).size).toBe(rounds.length);
        for (const r of rounds) {
          expect(new Set(r.options.map((o) => o.name)).size).toBe(4);
          for (const o of r.options) expect(inShapeTheme(o.name, t.id), `${t.id} ${o.name}`).toBe(true);
        }
        const deck = shapeRush(`s${s}`, t.id);
        deck.forEach((c, i) => {
          expect(c.options[0]).not.toBe(c.options[1]);
          for (const o of c.options) expect(inShapeTheme(o.name, t.id)).toBe(true);
          if (i) expect(c.country).not.toBe(deck[i - 1]!.country);
        });
      }
    });
  }

  for (const t of CAPITAL_THEMES.filter((x) => x.id !== "world")) {
    it(`capitals ${t.id}: ten countries of the region, four different cities`, () => {
      for (let s = 0; s < 30; s++) {
        const rounds = capitals(`s${s}`, t.id);
        expect(rounds).toHaveLength(10);
        expect(new Set(rounds.map((r) => r.country.name)).size).toBe(10);
        for (const r of rounds) {
          expect(r.country.region).toBe(t.id);
          expect(new Set(r.options).size).toBe(4);
          expect(r.options).toContain(r.country.capital);
        }
      }
      expect(CAPITAL_COUNTRIES.filter((c) => c.region === t.id).length).toBeGreaterThanOrEqual(10);
    });
  }
});
