import { describe, expect, it } from "vitest";
import { createSequence, failedLevel, playbackTiming, scoreLevel, SEQUENCE_LENGTH, TILES } from "./logic";

describe("echo", () => {
  it("makes the same sequence for the same seed, with no tile twice in a row", () => {
    expect(createSequence("x")).toEqual(createSequence("x"));
    expect(createSequence("x")).not.toEqual(createSequence("y"));
    for (let s = 0; s < 200; s++) {
      const seq = createSequence(`s${s}`);
      expect(seq).toHaveLength(SEQUENCE_LENGTH);
      seq.forEach((t, i) => {
        expect(t).toBeGreaterThanOrEqual(0);
        expect(t).toBeLessThan(TILES);
        if (i > 0) expect(t).not.toBe(seq[i - 1]);
      });
    }
  });

  it("uses every tile", () => {
    expect(new Set(createSequence("all")).size).toBe(TILES);
  });

  it("speeds up playback but never below a readable floor", () => {
    expect(playbackTiming(1).onMs).toBeGreaterThan(playbackTiming(8).onMs);
    expect(playbackTiming(40).onMs).toBe(280);
    expect(playbackTiming(40).gapMs).toBe(110);
  });

  it("pays more for longer sequences and for a brisk tempo", () => {
    expect(scoreLevel(5, [300, 300, 300, 300, 300]).points).toBe(5 * 40 + 5 * 15);
    expect(scoreLevel(5, [1600, 1600]).points).toBe(200);
    expect(scoreLevel(10, [800]).points).toBeGreaterThan(scoreLevel(5, [300]).points);
    expect(failedLevel(4).points).toBe(0);
  });
});

describe("echo difficulty", () => {
  it("normal timing is unchanged, easy slower, hard faster", async () => {
    const { playbackTiming } = await import("./logic");
    expect(playbackTiming(4, "normal")).toEqual(playbackTiming(4));
    expect(playbackTiming(4, "easy").onMs).toBeGreaterThan(playbackTiming(4).onMs);
    expect(playbackTiming(4, "hard").onMs).toBeLessThan(playbackTiming(4).onMs);
  });
});
