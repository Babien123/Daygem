import { describe, expect, it } from "vitest";
import { COLS, createScenes, ROUNDS, ROWS, scoreAnswer } from "./logic";

describe("shift", () => {
  it("changes exactly one thing per scene, and nothing overlaps", () => {
    for (let s = 0; s < 60; s++) {
      const scenes = createScenes(`s${s}`);
      expect(createScenes(`s${s}`)).toEqual(scenes);
      expect(scenes).toHaveLength(ROUNDS);
      for (const sc of scenes) {
        expect(new Set(sc.after.map((x) => x.slot)).size).toBe(sc.after.length);
        for (const x of sc.after) expect(x.slot).toBeLessThan(COLS * ROWS);
        const diffs = sc.after.filter((a) => {
          const b = sc.before.find((x) => x.id === a.id);
          return !b || b.slot !== a.slot || b.shape !== a.shape || b.color !== a.color;
        });
        expect(diffs.map((d) => d.id)).toEqual([sc.target]);
      }
    }
  });
  it("scores spotting and speed", () => {
    expect(scoreAnswer(true, 600, 5).points).toBe(250);
    expect(scoreAnswer(true, 600, 9).points).toBe(290);
    expect(scoreAnswer(false, 600, 9).points).toBe(0);
  });
});
