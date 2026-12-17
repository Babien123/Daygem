import { describe, expect, it } from "vitest";
import { SETS } from "./data";
import { createRounds, ROUNDS, scorePick, scoreRound } from "./logic";

describe("imposter", () => {
  it("has clean, well-formed sets", () => {
    expect(SETS.length).toBeGreaterThanOrEqual(120);
    for (const [imp, three, reason, wrong] of SETS) {
      const words = [imp, ...three];
      expect(new Set(words).size, imp).toBe(4);
      expect(new Set([reason, ...wrong]).size, imp).toBe(3);
      for (const w of [...words, reason, ...wrong]) expect(w.trim(), imp).toBe(w);
    }
    for (const t of [1, 2, 3]) expect(SETS.filter((s) => s[4] === t).length).toBeGreaterThanOrEqual(12);
  });
  it("deals ten rounds with no set twice", () => {
    for (const seed of ["a", "b", "c", "daily:1", "daily:2"]) {
      const rounds = createRounds(seed);
      expect(rounds).toHaveLength(ROUNDS);
      expect(new Set(rounds.map((r) => r.imposter + r.reason)).size).toBe(ROUNDS);
      for (const r of rounds) {
        expect(r.items).toContain(r.imposter);
        expect(r.reasons).toContain(r.reason);
        expect(r.reasons).toHaveLength(3);
      }
    }
  });
  it("scores imposter, speed, reason and combo", () => {
    const r = createRounds("a")[0]!;
    const p = scorePick(r, r.imposter, 500);
    expect(p.speed).toBe(60);
    expect(scoreRound(r, p, r.reason, 0).points).toBe(260);
    expect(scoreRound(r, p, r.reason, 2).points).toBe(312);
    expect(scoreRound(r, p, r.reasons.find((x) => x !== r.reason)!, 2).points).toBe(160);
    const wrong = scorePick(r, r.items.find((x) => x !== r.imposter)!, 500);
    expect(scoreRound(r, wrong, null, 2).points).toBe(0);
  });
});
