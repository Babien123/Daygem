import { describe, expect, it } from "vitest";
import { ENTRIES } from "./data";
import { BOARD, CLUES, createRounds, LADDER, ROUNDS, scoreRound, WRONG_COST } from "./logic";

describe("hunch", () => {
  it("has clean data", () => {
    expect(ENTRIES.length).toBeGreaterThanOrEqual(130);
    expect(new Set(ENTRIES.map((e) => `${e.kind}:${e.name}`)).size).toBe(ENTRIES.length);
    const kinds = new Set(ENTRIES.map((e) => e.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(ROUNDS);
    for (const k of kinds) expect(ENTRIES.filter((e) => e.kind === k).length, k).toBeGreaterThanOrEqual(BOARD + 2);
    for (const e of ENTRIES) {
      expect(e.clues).toHaveLength(CLUES);
      expect(new Set(e.clues).size, e.name).toBe(CLUES);
      for (const c of e.clues) {
        expect(c.trim(), e.name).toBe(c);
        expect(c.length, c).toBeLessThanOrEqual(110);
        expect(c.toLowerCase(), `${e.name} in its own clue`).not.toContain(e.name.toLowerCase());
      }
    }
  });
  it("deals six rounds of different kinds with the answer on the board", () => {
    for (const seed of ["a", "b", "c", "daily:1", "daily:2"]) {
      const rounds = createRounds(seed);
      expect(rounds).toHaveLength(ROUNDS);
      expect(new Set(rounds.map((r) => r.kind)).size).toBe(ROUNDS);
      for (const r of rounds) {
        expect(r.board).toHaveLength(BOARD);
        expect(new Set(r.board).size).toBe(BOARD);
        expect(r.board).toContain(r.answer);
        const kinds = new Set(r.board.map((n) => ENTRIES.find((e) => e.name === n && e.kind === r.kind)?.kind));
        expect([...kinds]).toEqual([r.kind]);
      }
    }
    expect(createRounds("x")).toEqual(createRounds("x"));
  });
  it("pays for early calls, charges wrong calls and builds a combo", () => {
    expect(scoreRound(true, 1, 0, 0).points).toBe(LADDER[0]);
    expect(scoreRound(true, 3, 0, 0).points).toBe(LADDER[2]);
    expect(scoreRound(true, 2, 1, 2).points).toBe(LADDER[1] - WRONG_COST);
    expect(scoreRound(true, 1, 0, 2).points).toBe(300);
    expect(scoreRound(true, 5, 1, 0).points).toBe(0);
    expect(scoreRound(false, 5, 3, 4).points).toBe(0);
    expect(scoreRound(true, 1, 0, 0).quality).toBe(1);
  });
});
