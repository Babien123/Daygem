import { describe, expect, it } from "vitest";
import { CARDS, countFor, createCards, scoreCall } from "./logic";

const key = (xs: { shape: number; color: number; x: number; y: number; r: number; rot: number }[]) =>
  xs
    .map((i) => `${i.shape}${i.color}${i.x},${i.y},${i.r},${[2, 5].includes(i.shape) ? i.rot % (i.shape === 5 ? 180 : 360) : 0}`)
    .sort()
    .join("|");

describe("same same", () => {
  it("same cards match and different cards really differ", () => {
    for (let s = 0; s < 40; s++) {
      const cards = createCards(`ss${s}`);
      expect(cards).toHaveLength(CARDS);
      let sames = 0;
      for (const c of cards) {
        if (c.same) {
          sames++;
          expect(key(c.right)).toBe(key(c.left));
        } else {
          expect(key(c.right)).not.toBe(key(c.left));
          expect(c.at).not.toBeNull();
        }
        for (const it of [...c.left, ...c.right]) {
          expect(it.x - it.r).toBeGreaterThan(0);
          expect(it.x + it.r).toBeLessThan(100);
        }
      }
      expect(sames).toBeGreaterThan(10);
      expect(sames).toBeLessThan(50);
    }
  });
  it("gets busier, is deterministic, pays speed and combos", () => {
    expect(countFor(20)).toBeGreaterThan(countFor(0));
    expect(createCards("q")).toEqual(createCards("q"));
    expect(scoreCall(true, 600, 0).points).toBeGreaterThan(scoreCall(true, 3500, 0).points);
    expect(scoreCall(true, 600, 4).points).toBeGreaterThan(scoreCall(true, 600, 0).points);
    expect(scoreCall(false, 600, 4).points).toBe(0);
  });
});
