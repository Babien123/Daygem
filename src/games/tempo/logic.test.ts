import { describe, expect, it } from "vitest";
import { beatPoints, createRounds, periodMs, ROUNDS, scoreRound } from "./logic";

describe("tempo", () => {
  it("makes deterministic rounds across the tempo range", () => {
    expect(createRounds("a")).toEqual(createRounds("a"));
    for (let s = 0; s < 50; s++) {
      const r = createRounds(`s${s}`);
      expect(r).toHaveLength(ROUNDS);
      expect(r[0]!.bpm).toBeLessThan(136);
      for (const x of r) expect(x.bpm).toBeGreaterThanOrEqual(72);
    }
  });

  it("scores perfect taps fully and drift less", () => {
    expect(beatPoints(10)).toBe(100);
    expect(beatPoints(-15)).toBe(100);
    expect(beatPoints(60)).toBeGreaterThan(beatPoints(100));
    expect(beatPoints(200)).toBe(0);
  });

  it("matches taps to the nearest beat once", () => {
    const p = periodMs(120);
    const beats = Array.from({ length: 8 }, (_, i) => 1000 + i * p);
    const perfect = scoreRound(beats, beats, p);
    expect(perfect.points).toBe(800);
    expect(perfect.meanAbs).toBe(0);
    // Double taps on one beat don't count twice; missing beats score zero.
    const sloppy = scoreRound(beats, [beats[0]! + 30, beats[0]! + 40, beats[2]! - 50], p);
    expect(sloppy.beats.filter((b) => b.err !== null)).toHaveLength(2);
    expect(sloppy.points).toBe(beatPoints(30) + beatPoints(-50));
    expect(sloppy.meanErr).toBe(-10);
  });
});
