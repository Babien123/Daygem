import { describe, expect, it } from "vitest";
import { bringToTop, cycle, deckOrder, pendingReveal } from "./deck";

const slots = (...states: ("open" | "done" | "locked")[]) => states.map((state, index) => ({ index, state }));

describe("deckOrder", () => {
  it("nothing played: set order, first on top", () => {
    expect(deckOrder(slots("open", "open", "open"))).toEqual({ order: [0, 1, 2], fan: false });
  });
  it("the first unplayed card is on top, finished cards at the bottom", () => {
    expect(deckOrder(slots("done", "open", "open"))).toEqual({ order: [1, 2, 0], fan: false });
    expect(deckOrder(slots("open", "done", "open"))).toEqual({ order: [0, 2, 1], fan: false });
    expect(deckOrder(slots("done", "done", "open"))).toEqual({ order: [2, 0, 1], fan: false });
    expect(deckOrder(slots("open", "done", "done"))).toEqual({ order: [0, 1, 2], fan: false });
  });
  it("all done: a fan", () => {
    expect(deckOrder(slots("done", "done", "done"))).toEqual({ order: [0, 1, 2], fan: true });
  });
  it("locked slots sit at the very bottom and don't hold up the fan", () => {
    expect(deckOrder(slots("locked", "open", "done")).order).toEqual([1, 2, 0]);
    expect(deckOrder(slots("done", "done", "locked"))).toEqual({ order: [0, 1, 2], fan: true });
    expect(deckOrder(slots("locked", "locked", "locked")).fan).toBe(false);
  });
});

describe("browsing", () => {
  it("a swipe sends the top card to the back, and back again", () => {
    expect(cycle([0, 1, 2])).toEqual([1, 2, 0]);
    expect(cycle([0, 1, 2], -1)).toEqual([2, 0, 1]);
    expect(cycle(cycle(cycle([0, 1, 2])))).toEqual([0, 1, 2]);
    expect(cycle([4])).toEqual([4]);
  });
  it("a tap brings a card to the top and keeps the rest in order", () => {
    expect(bringToTop([0, 1, 2], 2)).toEqual([2, 0, 1]);
    expect(bringToTop([0, 1, 2], 0)).toEqual([0, 1, 2]);
    expect(bringToTop([0, 1, 2], 9)).toEqual([0, 1, 2]);
  });
});

describe("pendingReveal", () => {
  const now = Date.parse("2026-12-19T12:00:00Z");
  const at = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();
  it("picks the newest finished game that hasn't been shown", () => {
    expect(pendingReveal([{ id: "a", finishedAt: at(5) }, { id: "b", finishedAt: at(1) }], [], now)).toBe("b");
    expect(pendingReveal([{ id: "a", finishedAt: at(5) }, { id: "b", finishedAt: at(1) }], ["b"], now)).toBe("a");
  });
  it("shows nothing twice, and nothing for old results", () => {
    expect(pendingReveal([{ id: "a", finishedAt: at(1) }], ["a"], now)).toBeNull();
    expect(pendingReveal([{ id: "a", finishedAt: at(300) }], [], now)).toBeNull();
    expect(pendingReveal([], [], now)).toBeNull();
  });
});
