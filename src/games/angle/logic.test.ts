import { describe, expect, it } from "vitest";
import { createRounds, ROUNDS, scoreGuess } from "./logic";

describe("angle", () => {
  it("deals acute and obtuse first, reflex later, avoiding easy anchors", () => {
    for (let s = 0; s < 30; s++) {
      const r = createRounds(`a${s}`);
      expect(createRounds(`a${s}`)).toEqual(r);
      expect(r).toHaveLength(ROUNDS);
      for (const x of r.slice(0, 4)) expect(x.deg).toBeLessThan(180);
      for (const x of r) for (const a of [90, 180, 270]) expect(Math.abs(x.deg - a)).toBeGreaterThan(6);
    }
  });
  it("scores by how far off you are", () => {
    const r = { deg: 50, start: 0, armA: 1, armB: 1 };
    expect(scoreGuess(r, 50).points).toBe(250);
    expect(scoreGuess(r, 55).points).toBeGreaterThan(scoreGuess(r, 60).points);
    expect(scoreGuess(r, 80).points).toBe(0);
  });
});
