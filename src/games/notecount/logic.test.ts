import { describe, expect, it } from "vitest";
import { createRounds, MAX_ANSWER, MIN_ANSWER, ROUNDS, scoreAnswer } from "./logic";

describe("notecount", () => {
  it("writes bursts whose count matches their notes", () => {
    for (let s = 0; s < 80; s++) {
      const rs = createRounds(`n${s}`);
      expect(createRounds(`n${s}`)).toEqual(rs);
      expect(rs).toHaveLength(ROUNDS);
      rs.forEach((r, i) => {
        expect(r.count).toBe(r.notes.length);
        expect(r.count).toBeGreaterThanOrEqual(MIN_ANSWER);
        expect(r.count).toBeLessThanOrEqual(MAX_ANSWER);
        if (i > 0) expect(r.count).not.toBe(rs[i - 1]!.count);
        // No two identical notes at the same time (that would sound like one).
        expect(new Set(r.notes.map((n) => `${n.t}:${n.pitch}`)).size).toBe(r.notes.length);
        const onsets = [...new Set(r.notes.map((n) => n.t))].sort((a, b) => a - b);
        onsets.slice(1).forEach((t, k) => expect(t - onsets[k]!).toBeGreaterThanOrEqual(85));
      });
      expect(rs.slice(9).some((r) => new Set(r.notes.map((n) => n.t)).size < r.notes.length)).toBe(true);
    }
  });
  it("scores exact, near and wrong", () => {
    expect(scoreAnswer(5, 5, 0, 0).points).toBe(200);
    expect(scoreAnswer(5, 5, 9000, 5).points).toBe(150);
    const near = scoreAnswer(4, 5, 0, 3);
    expect(near.near).toBe(true);
    expect(near.points).toBe(40);
    expect(scoreAnswer(2, 5, 0, 3).points).toBe(0);
  });
});
