import { describe, expect, it } from "vitest";
import { compactTimeline, duelStory, syntheticTimeline, valueAt } from "./timeline";

describe("timelines", () => {
  it("compacts samples, keeping start, changes and the final score", () => {
    const samples: [number, number][] = Array.from({ length: 200 }, (_, i) => [i * 100, Math.floor(i / 2) * 10]);
    const tl = compactTimeline(samples, 20_000, 1000);
    expect(tl.length).toBeLessThanOrEqual(40);
    expect(tl[0]).toEqual([0, 0]);
    expect(tl[tl.length - 1]).toEqual([20_000, 1000]);
  });
  it("synthetic ghosts end on their score and only go up", () => {
    const tl = syntheticTimeline("x", 1234, 30_000);
    expect(tl[tl.length - 1]).toEqual([30_000, 1234]);
    for (let i = 1; i < tl.length; i++) expect(tl[i]![1]).toBeGreaterThanOrEqual(tl[i - 1]![1]);
    expect(syntheticTimeline("x", 1234, 30_000)).toEqual(tl);
  });
  it("finds the moment you took the lead", () => {
    const you: [number, number][] = [[0, 0], [5000, 100], [9000, 400]];
    const ghost: [number, number][] = [[0, 0], [2000, 200], [10000, 300]];
    expect(valueAt(you, 6000)).toBe(100);
    const st = duelStory(you, ghost);
    expect(st.swaps.map((x) => x.to)).toEqual(["ghost", "you"]);
    expect(st.swaps[1]!.t).toBe(9000);
    expect(st.worstGap!.by).toBe(200);
    expect(st.bestLead!.by).toBe(200);
  });
});
