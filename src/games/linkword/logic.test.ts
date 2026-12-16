import { describe, expect, it } from "vitest";
import { compound, PUZZLES } from "./data";
import { createRounds, normalise, ROUNDS, scoreAnswer } from "./logic";

describe("linkword", () => {
  it("puzzles are well formed", () => {
    const keys = new Set<string>();
    for (const p of PUZZLES) {
      expect(p.clues).toHaveLength(3);
      expect(new Set(p.clues).size).toBe(3);
      expect(p.answer).toMatch(/^[A-Z]{3,6}$/);
      for (const c of p.clues) expect(compound(p, c)).toMatch(/^[A-Z]+$/);
      const k = `${p.pos}:${p.answer}`;
      expect(keys.has(k)).toBe(false);
      keys.add(k);
    }
  });
  it("rounds never repeat an answer or reuse it as a clue", () => {
    for (let s = 0; s < 300; s++) {
      const r = createRounds(`s${s}`);
      expect(r).toHaveLength(ROUNDS);
      expect(new Set(r.map((p) => p.answer)).size).toBe(ROUNDS);
      for (const p of r) for (const q of r) expect(q.clues).not.toContain(p.answer);
    }
  });
  it("normalises typed answers", () => {
    expect(normalise(" light! ")).toBe("LIGHT");
  });
  it("scores speed and hints", () => {
    expect(scoreAnswer(true, 1000, 0, 0).points).toBe(350);
    expect(scoreAnswer(true, 1000, 2, 0).points).toBe(270);
    expect(scoreAnswer(true, 29_000, 6, 0).points).toBe(50);
    expect(scoreAnswer(false, 1000, 0, 4).points).toBe(0);
    expect(scoreAnswer(true, 1000, 0, 5).points).toBe(525);
  });
});
