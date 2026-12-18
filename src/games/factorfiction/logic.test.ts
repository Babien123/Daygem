import { describe, expect, it } from "vitest";
import { STATEMENTS } from "./data";
import { compactRounds, createDeck, DECK, scoreCard } from "./logic";

describe("factorfiction", () => {
  it("data is clean", () => {
    expect(STATEMENTS.length).toBeGreaterThanOrEqual(250);
    expect(new Set(STATEMENTS.map((s) => s[0])).size).toBe(STATEMENTS.length);
    for (const [text, , why] of STATEMENTS) {
      expect(text.length, text).toBeLessThanOrEqual(110);
      expect(why.length, why).toBeLessThanOrEqual(120);
      expect(/[.?!']$/.test(text), text).toBe(true);
    }
    for (const tier of [1, 2, 3]) for (const truth of [true, false]) expect(STATEMENTS.filter((s) => s[3] === tier && s[1] === truth).length).toBeGreaterThanOrEqual(15);
  });
  it("decks are balanced, unique and ramp up", () => {
    for (let s = 0; s < 200; s++) {
      const d = createDeck(`s${s}`);
      expect(d).toHaveLength(DECK);
      expect(new Set(d.map((c) => c.text)).size).toBe(DECK);
      const first30 = d.slice(0, 30);
      const facts = first30.filter((c) => c.truth).length;
      expect(facts).toBeGreaterThanOrEqual(8);
      expect(facts).toBeLessThanOrEqual(22);
      expect(d.slice(0, 6).every((c) => c.tier === 1)).toBe(true);
      let run = 1;
      for (let i = 1; i < 30; i++) {
        run = d[i]!.truth === d[i - 1]!.truth ? run + 1 : 1;
        expect(run).toBeLessThanOrEqual(3);
      }
    }
  });
  it("scores and compacts", () => {
    const c = createDeck("x")[0]!;
    expect(scoreCard(c, c.truth, 300, 0).points).toBe(150);
    expect(scoreCard(c, !c.truth, 300, 0).points).toBe(0);
    expect(scoreCard(c, c.truth, 300, 5).points).toBe(225);
    const many = Array.from({ length: 55 }, () => ({ quality: 1, points: 10 }));
    const out = compactRounds(many);
    expect(out.length).toBeLessThanOrEqual(48);
    expect(compactRounds(many.slice(0, 30))).toHaveLength(30);
    expect(out.reduce((t, r) => t + r.points, 0)).toBe(550);
  });
});
