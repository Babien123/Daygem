import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createDeck, scorePick } from "@/games/flagrush/logic";
import { FLAG_COUNTRIES, LOOKALIKES } from "./data";
import { createRounds, ROUNDS, scoreAnswer } from "./logic";
import ratios from "./ratios.json";
import { FLAG_THEMES, themePool } from "./themes";

const codes = new Set(FLAG_COUNTRIES.map((c) => c.c));

describe("flag data", () => {
  it("has unique codes and names, a flag file and a ratio for each", () => {
    expect(codes.size).toBe(FLAG_COUNTRIES.length);
    expect(new Set(FLAG_COUNTRIES.map((c) => c.name)).size).toBe(FLAG_COUNTRIES.length);
    for (const c of FLAG_COUNTRIES) {
      expect(existsSync(`public/flags/${c.c}.svg`), c.c).toBe(true);
      expect((ratios as Record<string, number>)[c.c], c.c).toBeGreaterThan(0.5);
    }
  });
  it("lookalike groups only use known codes", () => {
    for (const g of LOOKALIKES) for (const c of g) expect(codes.has(c), c).toBe(true);
  });
  it("every theme has enough flags for a 4-option run", () => {
    for (const t of FLAG_THEMES) expect(themePool(t.id).length, t.id).toBeGreaterThanOrEqual(ROUNDS);
  });
});

describe("Flags", () => {
  for (const t of FLAG_THEMES) {
    it(`${t.id}: ten distinct flags, four distinct options from the theme, answer among them`, () => {
      const pool = new Set(themePool(t.id).map((c) => c.c));
      for (let s = 0; s < 40; s++) {
        const rounds = createRounds(`s${s}`, t.id);
        expect(rounds).toHaveLength(ROUNDS);
        expect(new Set(rounds.map((r) => r.country.c)).size).toBe(ROUNDS);
        for (const r of rounds) {
          expect(r.options).toHaveLength(4);
          expect(new Set(r.options.map((o) => o.c)).size).toBe(4);
          expect(r.options.some((o) => o.c === r.country.c)).toBe(true);
          for (const o of r.options) expect(pool.has(o.c), `${t.id} ${o.c}`).toBe(true);
        }
      }
    });
  }
  it("is deterministic and goes from easy to hard on World", () => {
    expect(createRounds("x", "world")).toEqual(createRounds("x", "world"));
    const r = createRounds("x");
    expect(r[0]!.country.t).toBe(1);
    expect(r[9]!.country.t).toBe(3);
  });
  it("late rounds use lookalikes when there are some", () => {
    const n = Array.from({ length: 50 }, (_, s) => createRounds(`l${s}`)[9]!.lookalike.length).filter((x) => x > 0).length;
    expect(n).toBeGreaterThan(10);
  });
  it("scores right answers only", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.country.c, 700, 0).points).toBeGreaterThan(200);
    expect(scoreAnswer(r, null, 700, 0).points).toBe(0);
  });
});

describe("Flag Rush", () => {
  for (const t of FLAG_THEMES) {
    it(`${t.id}: two different options, answer included, no flag twice in a row`, () => {
      for (let s = 0; s < 20; s++) {
        const deck = createDeck(`s${s}`, t.id);
        expect(deck.length).toBeGreaterThanOrEqual(40);
        deck.forEach((card, i) => {
          expect(card.options[0].c).not.toBe(card.options[1].c);
          expect(card.options.some((o) => o.c === card.country.c)).toBe(true);
          if (i) expect(card.country.c).not.toBe(deck[i - 1]!.country.c);
        });
      }
    });
  }
  it("scores a right pick", () => {
    const c = createDeck("x")[0]!;
    expect(scorePick(c, c.country, 500, 0).correct).toBe(true);
  });
});
