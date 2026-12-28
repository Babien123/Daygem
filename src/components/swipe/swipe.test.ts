import { describe, expect, it } from "vitest";
import { direction, intent, neighbour, nextToDraw, rubber, settleMs, tabOf, turns } from "./swipe";

describe("page swipe", () => {
  it("walks Home, Games, You, League, Ranks and back", () => {
    const walk = ["/"];
    for (let p = neighbour("/", 1); p; p = neighbour(p, 1)) walk.push(p);
    expect(walk).toEqual(["/", "/explore", "/profile", "/leagues", "/leaderboards"]);
    expect(neighbour("/leaderboards", -1)).toBe("/leagues");
    expect(neighbour("/", -1)).toBeNull();
    expect(neighbour("/play/outline", 1)).toBeNull();
  });
  it("knows which way a tapped tab moves, and which tab lights up", () => {
    expect(direction("/", "/profile")).toBe(1);
    expect(direction("/leaderboards", "/explore")).toBe(-1);
    expect(direction("/", "/")).toBeNull();
    expect(direction("/archive", "/")).toBeNull();
    expect((["/", "/explore", "/profile", "/leagues", "/leaderboards"] as const).map(tabOf)).toEqual([0, 1, 2, 2, 2]);
  });
  it("draws the pages beside first, and the open one last", () => {
    const order = (from: string) => {
      const out: string[] = [];
      for (let p = nextToDraw(from, out); p; p = nextToDraw(from, out)) out.push(p);
      return out;
    };
    expect(order("/explore")).toEqual(["/profile", "/", "/leagues", "/leaderboards", "/explore"]);
    expect(order("/play/outline")).toEqual([]);
  });
  it("tells a sideways swipe from a scroll", () => {
    expect(intent(3, 2)).toBeNull();
    expect(intent(-20, 6)).toBe("turn");
    expect(intent(12, 11)).toBe("scroll");
    expect(intent(2, 40)).toBe("scroll");
  });
  it("turns on a long drag or a quick flick, not on a small nudge or a flick back", () => {
    expect(turns(-200, 0, 400)).toBe(true);
    expect(turns(-40, -0.8, 400)).toBe(true);
    expect(turns(-60, -0.05, 400)).toBe(false);
    expect(turns(-250, 0.6, 400)).toBe(false);
  });
  it("gives only a little at the ends and never takes long", () => {
    expect(rubber(400, 400)).toBeLessThan(65);
    expect(rubber(-30, 400)).toBeLessThan(0);
    expect(settleMs(400, 0)).toBe(340);
    expect(settleMs(10, 3)).toBe(190);
  });
});
