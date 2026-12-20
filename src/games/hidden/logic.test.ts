import { describe, expect, it } from "vitest";
import { isPlayable } from "@/games/kit/words-extra";
import { createHidden, isHit, offsets, PLAN, ROUNDS, scoreRound, spanOf, themeHits } from "./logic";
import { THEMES } from "./themes";

describe("hidden", () => {
  it("hides exactly one theme word across a gap, every round", () => {
    for (let s = 0; s < 80; s++) {
      const rounds = createHidden(`s${s}`);
      expect(rounds.length).toBe(ROUNDS);
      expect(new Set(rounds.map((r) => r.target)).size).toBe(ROUNDS);
      rounds.forEach((r, i) => {
        const line = r.words.join("");
        expect(r.words.length).toBe(PLAN[i]!.words);
        expect(line.slice(r.start, r.start + r.target.length)).toBe(r.target);
        expect(r.theme.words).toContain(r.target);
        expect(themeHits(line, r.theme)).toEqual([{ word: r.target, at: r.start }]);
        for (const w of r.words) expect(isPlayable(w), w).toBe(true);
        expect(new Set(r.words).size).toBe(r.words.length);
        // Never inside a single word: it always crosses at least one gap.
        const offs = offsets(r.words);
        const end = r.start + r.target.length;
        expect(offs.some((o) => o > r.start && o < end)).toBe(true);
      });
    }
  }, 60_000);
  it("deep rounds are mostly deep", () => {
    let deep = 0;
    let total = 0;
    for (let s = 0; s < 100; s++)
      createHidden(`d${s}`).forEach((r, i) => {
        if (PLAN[i]!.depth !== 2) return;
        total++;
        const offs = offsets(r.words);
        const end = r.start + r.target.length;
        if (!offs.includes(r.start) && !offs.includes(end) && end !== r.words.join("").length) deep++;
      });
    expect(deep / total).toBeGreaterThan(0.95);
  }, 60_000);
  it("themes are clean and unique", () => {
    for (const t of THEMES) {
      expect(new Set(t.words).size).toBe(t.words.length);
      for (const w of t.words) expect(w).toMatch(/^[A-Z]{4,7}$/);
    }
  });
  it("selection and scoring", () => {
    const r = { theme: THEMES[1]!, target: "CARROT", words: ["SCAR", "ROTS"], start: 1 };
    expect(spanOf("SCARROTS", 6, 1)).toEqual({ from: 1, to: 6, text: "CARROT" });
    expect(isHit(r, 1, 6)).toBe(true);
    expect(isHit(r, 1, 5)).toBe(false);
    expect(scoreRound(false, 1000, 0, 0).points).toBe(0);
    expect(scoreRound(true, 1000, 0, 0).points).toBe(200);
    expect(scoreRound(true, 60_000, 1, 0).points).toBe(70);
    expect(scoreRound(true, 60_000, 0, 5).points).toBe(150);
  });
});
