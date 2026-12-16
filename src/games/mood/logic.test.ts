import { describe, expect, it } from "vitest";
import { chordNotes, createChords, ROUNDS, scoreAnswer } from "./logic";

describe("mood", () => {
  it("builds chords and their inversions", () => {
    expect(chordNotes(0, "major", 0)).toEqual([0, 4, 7]);
    expect(chordNotes(0, "minor", 0)).toEqual([0, 3, 7]);
    expect(chordNotes(0, "major", 1)).toEqual([4, 7, 12]);
    expect(chordNotes(0, "minor", 2)).toEqual([7, 12, 15]);
  });
  it("deals half major, half minor, getting harder", () => {
    for (let s = 0; s < 20; s++) {
      const c = createChords(`m${s}`);
      expect(createChords(`m${s}`)).toEqual(c);
      expect(c).toHaveLength(ROUNDS);
      expect(c.filter((x) => x.quality === "major")).toHaveLength(ROUNDS / 2);
      expect(c.slice(0, 4).every((x) => x.arpeggio)).toBe(true);
      expect(c.slice(4).some((x) => x.arpeggio)).toBe(false);
    }
  });
  it("scores right answers with speed and streak", () => {
    expect(scoreAnswer(true, 400, 0).points).toBe(200);
    expect(scoreAnswer(true, 5000, 0).points).toBe(100);
    expect(scoreAnswer(true, 400, 5).points).toBe(300);
    expect(scoreAnswer(false, 400, 5).points).toBe(0);
  });
});
