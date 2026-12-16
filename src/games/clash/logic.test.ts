import { describe, expect, it } from "vitest";
import { createCards, scoreTap } from "./logic";

describe("clash", () => {
  it("mostly mismatched cards, no repeated ink", () => {
    const cards = createCards("a");
    const mismatched = cards.filter((c) => c.word !== c.ink).length / cards.length;
    expect(mismatched).toBeGreaterThan(0.65);
    for (let i = 1; i < cards.length; i++) expect(cards[i]!.ink).not.toBe(cards[i - 1]!.ink);
  });
  it("scores the ink, not the word", () => {
    const c = createCards("a").find((x) => x.word !== x.ink)!;
    expect(scoreTap(c, c.ink, 300, 0).points).toBe(60);
    expect(scoreTap(c, c.word, 300, 0).points).toBe(0);
  });
});
