import { describe, expect, it } from "vitest";
import { createRounds, degreeToSemis, ROUNDS, scoreAnswer } from "./logic";

describe("contour", () => {
  it("writes four distinct shapes with the melody among them", () => {
    for (let s = 0; s < 60; s++) {
      const rs = createRounds(`c${s}`);
      expect(createRounds(`c${s}`)).toEqual(rs);
      expect(rs).toHaveLength(ROUNDS);
      for (const r of rs) {
        expect(r.options).toHaveLength(4);
        expect(r.options[r.answer]).toEqual(r.melody);
        const keys = new Set(r.options.map((o) => o.join(",")));
        expect(keys.size).toBe(4);
        for (const o of r.options) {
          expect(o).toHaveLength(r.melody.length);
          expect(Math.min(...o)).toBe(0);
          expect(Math.max(...o)).toBeLessThanOrEqual(10);
        }
      }
      expect(rs[0]!.melody).toHaveLength(4);
      expect(rs[14]!.melody).toHaveLength(7);
    }
  });
  it("puts the answer in every position over a game", () => {
    const pos = new Set(Array.from({ length: 10 }, (_, s) => createRounds(`p${s}`).map((r) => r.answer)).flat());
    expect(pos.size).toBe(4);
  });
  it("maps degrees to a major scale", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((d) => degreeToSemis(0, d))).toEqual([0, 2, 4, 5, 7, 9, 11, 12]);
  });
  it("scores speed and streaks", () => {
    expect(scoreAnswer(false, 100, 3).points).toBe(0);
    expect(scoreAnswer(true, 100, 0).points).toBe(200);
    expect(scoreAnswer(true, 9000, 0).points).toBe(100);
    expect(scoreAnswer(true, 9000, 5).points).toBe(150);
  });
});
