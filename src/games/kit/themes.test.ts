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

import { createRounds as landmass } from "@/games/landmass/logic";
import { createRounds as dueNorth } from "@/games/duenorth/logic";
import { CITIES } from "@/games/pinpoint/logic";
import { cityInTheme } from "@/games/kit/shape-themes";

describe("themes in Landmass and Due North", () => {
  it("World is exactly the old daily content", () => {
    for (const seed of ["daily:1", "daily:9", "practice:y"]) {
      expect(landmass(seed, "world")).toEqual(landmass(seed));
      expect(dueNorth(seed, "world")).toEqual(dueNorth(seed));
    }
  });
  for (const t of SHAPE_THEMES.filter((x) => x.id !== "world")) {
    it(`${t.id}: pairs and cities come from the theme, nothing repeats`, () => {
      for (let s = 0; s < 25; s++) {
        const rounds = landmass(`s${s}`, t.id);
        expect(rounds).toHaveLength(7);
        const names = rounds.flatMap((r) => [r.a.name, r.b.name]);
        expect(new Set(names).size).toBe(names.length);
        for (const r of rounds) {
          expect(inShapeTheme(r.a.name, t.id) && inShapeTheme(r.b.name, t.id)).toBe(true);
          expect((r.answer === 0 ? r.a : r.b).area).toBeGreaterThan((r.answer === 0 ? r.b : r.a).area);
        }
        // The size gap still narrows over the run.
        expect(rounds[0]!.ratio).toBeGreaterThan(rounds[6]!.ratio);
        const dn = dueNorth(`s${s}`, t.id);
        expect(dn).toHaveLength(6);
        const cities = dn.flatMap((r) => r.cities);
        expect(new Set(cities.map((c) => c.name)).size).toBe(cities.length);
        for (const c of cities) expect(cityInTheme(c, t.id), `${t.id} ${c.name}`).toBe(true);
      }
      expect(CITIES.filter((c) => cityInTheme(c, t.id)).length).toBeGreaterThan(24);
    });
  }
});
