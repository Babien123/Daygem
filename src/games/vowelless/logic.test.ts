import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import { THEMES } from "./data";
import { consonants, createRounds, scoreAnswer, skeleton, tierOf } from "./logic";

describe("vowelless", () => {
  it("data follows the rules", () => {
    const all = THEMES.flatMap((t) => t.items);
    const seen = new Set<string>();
    for (const w of all) {
      expect(w).toMatch(/^[A-Z]+( [A-Z]+)*$/);
      expect(consonants(w).length, w).toBeGreaterThanOrEqual(4);
      expect(seen.has(consonants(w)), w).toBe(false);
      seen.add(consonants(w));
    }
    for (const t of THEMES) {
      expect(t.items.length, t.name).toBeGreaterThanOrEqual(18);
      for (const tier of [1, 2, 3]) expect(THEMES.some((x) => x.items.some((w) => tierOf(w) === tier))).toBe(true);
    }
  });
  it("skeletons keep the consonants in order and hide the word breaks", () => {
    const rng = createRng("k");
    for (const w of THEMES.flatMap((t) => t.items)) {
      const g = skeleton(w, rng);
      expect(g.join("")).toBe(consonants(w));
      for (const part of g) expect(part.length).toBeGreaterThanOrEqual(2);
    }
  });
  it("rounds are deterministic, grow, and offer four distinct choices from the theme", () => {
    for (let s = 0; s < 50; s++) {
      const rs = createRounds(`s${s}`);
      expect(rs).toEqual(createRounds(`s${s}`));
      expect(new Set(rs.map((r) => r.answer)).size).toBe(rs.length);
      for (const r of rs) {
        expect(new Set(r.options).size).toBe(4);
        expect(r.options).toContain(r.answer);
        const theme = THEMES.find((t) => t.name === r.theme)!;
        for (const o of r.options) expect(theme.items).toContain(o);
      }
      for (let i = 1; i < rs.length; i++) expect(rs[i]!.theme === rs[i - 1]!.theme && rs.length > THEMES.length ? true : rs[i]!.theme !== rs[i - 1]!.theme).toBe(true);
    }
  });
  it("scores", () => {
    const r = createRounds("x")[0]!;
    expect(scoreAnswer(r, r.answer, 500, 0).points).toBe(250);
    expect(scoreAnswer(r, r.answer, null, 0).points).toBe(60);
    expect(scoreAnswer(r, r.answer, 20_000, 5).points).toBe(150);
    expect(scoreAnswer(r, "NOPE", 500, 5).points).toBe(0);
  });
});
