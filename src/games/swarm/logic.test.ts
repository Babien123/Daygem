import { describe, expect, it } from "vitest";
import { createRounds, guessAt, posOf, ROUNDS, scoreGuess } from "./logic";

describe("swarm", () => {
  it("makes deterministic rounds across the range", () => {
    const r = createRounds("x");
    expect(r).toEqual(createRounds("x"));
    expect(r).toHaveLength(ROUNDS);
    for (const x of r) {
      expect(x.dots).toHaveLength(x.count);
      for (const d of x.dots) {
        expect(d.x).toBeGreaterThanOrEqual(2);
        expect(d.y).toBeLessThanOrEqual(98);
      }
    }
    const counts = r.map((x) => x.count).sort((a, b) => a - b);
    expect(counts[0]).toBeLessThan(41);
    expect(counts[5]).toBeGreaterThan(419);
  });
  it("scores by ratio", () => {
    expect(scoreGuess(104, 100).points).toBe(1000);
    expect(scoreGuess(200, 100).points).toBe(0);
    expect(scoreGuess(50, 100).points).toBe(0);
    expect(scoreGuess(120, 100).points).toBeGreaterThan(scoreGuess(150, 100).points);
    expect(scoreGuess(80, 100).off).toBeCloseTo(-0.2);
  });
  it("log slider round-trips", () => {
    expect(guessAt(0)).toBe(5);
    expect(guessAt(1)).toBe(1000);
    expect(guessAt(posOf(250))).toBe(250);
  });
});
