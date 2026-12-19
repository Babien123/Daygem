import { describe, expect, it } from "vitest";
import { CARDS, createStream, scoreAnswer } from "./logic";

const key = (c: { shape: string; colour: string }) => `${c.shape}|${c.colour}`;

describe("seen it", () => {
  it("labels every card truthfully", () => {
    for (const seed of ["a", "b", "c", "daily:1", "daily:99"]) {
      const cards = createStream(seed);
      expect(cards).toHaveLength(CARDS);
      const shown = new Map<string, number>();
      cards.forEach((c, i) => {
        const k = key(c);
        if (c.seen) {
          expect(shown.has(k)).toBe(true);
          expect(i - shown.get(k)!).toBe(c.lag);
        } else expect(shown.has(k)).toBe(false);
        shown.set(k, i);
      });
      const repeats = cards.filter((c) => c.seen).length;
      expect(repeats).toBeGreaterThan(10);
      expect(repeats).toBeLessThan(28);
      expect(Math.max(...cards.map((c) => c.lag))).toBeGreaterThanOrEqual(6);
    }
  });
  it("scores right, wrong and timed out answers", () => {
    const card = { shape: "star" as const, colour: "red" as const, lag: 8, seen: true, lure: false, ms: 2000 };
    const a = scoreAnswer(card, true, 99_999, 0);
    expect(a.points).toBe(124);
    expect(scoreAnswer(card, false, 100, 0).points).toBe(0);
    expect(scoreAnswer(card, null, 100, 0).timedOut).toBe(true);
    expect(scoreAnswer({ ...card, seen: false, lag: 0 }, false, 99_999, 5).points).toBe(150);
  });
});
