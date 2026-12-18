import { describe, expect, it } from "vitest";
import { createWords, isGuess, letterStates, mark, scoreCrack } from "./logic";
import { TIER1, TIER2 } from "./answers";

describe("crack", () => {
  it("answers are clean five-letter words we also accept as guesses", () => {
    const all = [...TIER1.split(" "), ...TIER2.split(" ")];
    expect(all.length).toBeGreaterThan(600);
    expect(new Set(all).size).toBe(all.length);
    for (const w of all) {
      expect(w).toMatch(/^[A-Z]{5}$/);
      expect(isGuess(w), w).toBe(true);
    }
    for (const bad of ["DAMNS", "FLIED", "SEXES", "IDIOT"]) expect(all).not.toContain(bad);
  });
  it("marks duplicates like the classic rules", () => {
    expect(mark("CRANE", "CRANE")).toEqual(["right", "right", "right", "right", "right"]);
    expect(mark("EERIE", "THEME")).toEqual(["near", "out", "out", "out", "right"]);
    expect(mark("ALLOT", "HELLO")).toEqual(["out", "near", "right", "near", "out"]);
    expect(mark("LLAMA", "HELLO")).toEqual(["near", "near", "out", "out", "out"]);
    expect(letterStates(["ALLOT", "HELLO"], "HELLO")).toMatchObject({ H: "right", L: "right", A: "out", O: "right" });
  });
  it("words are deterministic and distinct", () => {
    const w = createWords("x");
    expect(w).toEqual(createWords("x"));
    expect(new Set(w.map((t) => t.answer)).size).toBe(3);
    expect(isGuess("QZXVW")).toBe(false);
  });
  it("scores", () => {
    expect(scoreCrack("CRANE", true, 1, 1000, 0).points).toBe(500);
    expect(scoreCrack("CRANE", true, 6, 200_000, 0).points).toBe(130);
    expect(scoreCrack("CRANE", true, 3, 200_000, 2).points).toBe(336);
    expect(scoreCrack("CRANE", false, 6, 1000, 2).points).toBe(0);
  });
});
