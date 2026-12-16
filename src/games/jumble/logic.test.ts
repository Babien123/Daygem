import { describe, expect, it } from "vitest";
import { createRng } from "@/platform/rng";
import { accepts, createRounds, scoreSolve, scramble } from "./logic";
import { EIGHT, FIVE, SEVEN, SIX } from "./words";

describe("jumble", () => {
  it("word lists are clean and unique", () => {
    const all = [...FIVE, ...SIX, ...SEVEN, ...EIGHT];
    expect(new Set(all.map((e) => e.word)).size).toBe(all.length);
    for (const [list, n] of [[FIVE, 5], [SIX, 6], [SEVEN, 7], [EIGHT, 8]] as const) for (const e of list) expect(e.word).toMatch(new RegExp(`^[A-Z]{${n}}$`));
    // No word in the list is an anagram of another (the clue must point to one answer).
    const key = (w: string) => [...w].sort().join("");
    expect(new Set(all.map((e) => key(e.word))).size).toBe(all.length);
  });
  it("scrambles always change the word and keep its letters", () => {
    const rng = createRng("t");
    for (const e of [...FIVE, ...EIGHT]) {
      const s = scramble(e.word, rng);
      expect(s.join("")).not.toBe(e.word);
      expect([...s].sort().join("")).toBe([...e.word].sort().join(""));
    }
  });
  it("rounds are deterministic, grow longer and accept alternates", () => {
    const r = createRounds("x");
    expect(r).toEqual(createRounds("x"));
    expect(r[0]!.word).toHaveLength(5);
    expect(r[r.length - 1]!.word).toHaveLength(8);
    expect(accepts({ word: "ORANGE", clue: "", alts: ["ONAGER"] }, "ONAGER")).toBe(true);
    expect(scoreSolve("PIANO", 1000).points).toBe(200);
    expect(scoreSolve("PIANO", 30_000).points).toBe(100);
  });
});
