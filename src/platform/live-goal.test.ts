import { describe, expect, it } from "vitest";
import { type Climb, climb, type Rung, rungsOf, START } from "./live-goal";

const row = (rank: number, score: number, you?: true) => ({ rank, score, name: `Player 00${rank + 10}`, ...(you ? { you } : {}) });
const play = (rungs: readonly Rung[], ...scores: number[]) => scores.reduce<Climb>((c, s) => climb(c, rungs, s), START);

describe("places a run can take", () => {
  it("is the top three before you have a score", () => {
    const top = [row(1, 900), row(2, 700), row(3, 500), row(4, 300)];
    expect(rungsOf({ top, me: null, near: [] }, "pop").map((r) => r.rank)).toEqual([3, 2, 1]);
  });
  it("is only what lies above your best, near you and at the top, each once", () => {
    const top = [row(1, 900), row(2, 700)];
    const near = [row(2, 700), row(40, 320), row(41, 300, true), row(42, 280)];
    expect(rungsOf({ top, near, me: near[2]! }, "pop")).toEqual([{ rank: 40, score: 320 }, { rank: 2, score: 700 }, { rank: 1, score: 900 }]);
  });
  it("names whoever has picked a name, and asks for one point more, to pass them", () => {
    const top = [row(1, 900), { rank: 2, score: 700, name: "Oskar" }, { ...row(2, 700) }, row(4, 300)];
    expect(rungsOf({ top, me: null }, "pop")).toEqual([{ rank: 2, score: 701, name: "Oskar" }, { rank: 1, score: 900 }]);
  });
  it("is nothing when you lead, without a board, or when the running score goes up and down", () => {
    const top = [row(1, 900, true), row(2, 700)];
    expect(rungsOf({ top, near: top, me: top[0]! }, "pop")).toEqual([]);
    expect(rungsOf(null, "pop")).toEqual([]);
    expect(rungsOf({ top: [row(1, 900)], me: null }, "turncoat")).toEqual([]);
  });
});

describe("the climb", () => {
  const rungs = [{ rank: 3, score: 1000 }, { rank: 2, score: 1100 }, { rank: 1, score: 5000 }];
  it("says nothing far away, then the place within reach, and keeps it", () => {
    expect(play(rungs, 100, 200, 300, 400).goal).toBeNull();
    const c = play(rungs, 100, 200, 300, 400, 500, 600, 700, 800, 880);
    expect(c.goal).toEqual({ rank: 3, score: 1000, from: 880 });
    expect(climb(c, rungs, 950).goal?.from).toBe(880);
  });
  it("counts one more answer as within reach in games with few, big ones", () => {
    expect(play([{ rank: 1, score: 2600 }], 850, 1700).goal?.rank).toBe(1);
    expect(play([{ rank: 1, score: 4200 }], 850, 1700).goal).toBeNull();
  });
  it("takes the best place passed, level counts, and goes on to the next", () => {
    const c = play(rungs, 500, 990, 1000);
    expect(c.taken?.rank).toBe(3);
    expect(c.goal?.rank).toBe(2);
    expect(play(rungs, 500, 990, 1200)).toMatchObject({ taken: { rank: 2 }, goal: null });
  });
  it("gives the place back when points are lost", () => {
    expect(play(rungs, 500, 990, 1000, 960)).toMatchObject({ taken: null, goal: { rank: 3 } });
  });
  it("stays quiet in a game that gives all its points at the end", () => {
    expect(play(rungs, 1050)).toMatchObject({ goal: null, taken: null });
  });
});
