import { describe, expect, it } from "vitest";
import { type Bidder, BUDGET, createDay, freshBidders, LOTS, playLot, pointsOf, resolve, rivalBid, scoreAuction, worthTo } from "./logic";

function run(seed: string, bid: (b: Bidder[], i: number) => number) {
  const day = createDay(seed);
  let b = freshBidders();
  for (let i = 0; i < LOTS; i++) b = playLot(day, b, i, bid(b, i)).bidders;
  return scoreAuction(b);
}

describe("auction", () => {
  it("deals eight lots with every collection in play", () => {
    for (let s = 0; s < 40; s++) {
      const d = createDay(`d${s}`);
      expect(createDay(`d${s}`)).toEqual(d);
      expect(d.lots).toHaveLength(LOTS);
      for (const c of ["maps", "clocks", "vases"]) expect(d.lots.filter((l) => l.col === c).length).toBeGreaterThanOrEqual(2);
      expect(new Set(d.lots.map((l) => l.name)).size).toBe(LOTS);
    }
  });
  it("rivals never bid more than they have", () => {
    for (let s = 0; s < 30; s++) {
      const day = createDay(`r${s}`);
      let b = freshBidders();
      for (let i = 0; i < LOTS; i++) {
        for (let r = 0; r < 3; r++) {
          const x = rivalBid(day, r, b, i);
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(b[r + 1]!.coins);
        }
        b = playLot(day, b, i, 0).bidders;
      }
      for (const x of b) expect(x.coins).toBeGreaterThanOrEqual(0);
    }
  });
  it("counts sets and set progress", () => {
    const m = (v: number) => ({ col: "maps" as const, name: `m${v}`, value: v });
    expect(pointsOf([m(2), m(3), m(4)])).toEqual({ items: 9, sets: 12, total: 21 });
    expect(worthTo([m(2), m(3)], m(5))).toBe(17);
    expect(worthTo([m(2)], m(5))).toBe(9);
  });
  it("breaks ties by coins left, then in your favour", () => {
    const b = freshBidders();
    expect(resolve([5, 5, 3, 0], b)).toBe(0);
    b[0] = { coins: 10, won: [] };
    expect(resolve([5, 5, 3, 0], b)).toBe(1);
    expect(resolve([0, 0, 0, 0], b)).toBeNull();
  });
  it("sitting on your coins loses; reading the room wins", () => {
    let smart = 0;
    for (let s = 0; s < 30; s++) {
      expect(run(`g${s}`, () => 0).place).toBeGreaterThan(1);
      // A steady player: spend a fair share, scaled by what the lot is worth to them.
      const day = createDay(`g${s}`);
      const r = run(`g${s}`, (b, i) => Math.round((b[0]!.coins / (LOTS - i)) * (worthTo(b[0]!.won, day.lots[i]!) / 5.5)));
      if (r.place === 1) smart++;
    }
    expect(smart).toBeGreaterThanOrEqual(10);
    expect(smart).toBeLessThanOrEqual(24);
  });
  it("scores points plus a first-place bonus", () => {
    const b = freshBidders();
    b[0]!.won = [{ col: "vases", name: "a", value: 9 }];
    expect(scoreAuction(b)).toMatchObject({ mine: 9, place: 1, points: 390 });
    expect(BUDGET).toBe(40);
  });
});
