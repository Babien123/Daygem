import { describe, expect, it } from "vitest";
import { createRounds, PLAN, perfectBonus, sameOrder, scoreServe } from "./logic";

describe("last orders", () => {
  it("builds rounds with distinct guests and every order on the menu", () => {
    for (const seed of ["a", "b", "c", "daily:3"]) {
      const rounds = createRounds(seed);
      expect(rounds).toHaveLength(PLAN.length);
      rounds.forEach((r, k) => {
        const [n, per] = PLAN[k]!;
        expect(r.guests).toHaveLength(n);
        expect(new Set(r.guests.map((g) => g.shape)).size).toBe(n);
        expect(new Set(r.guests.map((g) => g.colour)).size).toBe(n);
        expect(new Set(r.guests.map((g) => [...g.wants].sort().join("+"))).size).toBe(n);
        for (const g of r.guests) {
          expect(g.wants).toHaveLength(per);
          for (const w of g.wants) expect(r.menu).toContain(w);
        }
        expect(r.menu.length).toBeGreaterThanOrEqual(6);
        expect([...r.serveOrder].sort()).toEqual(r.guests.map((_, i) => i));
        expect(r.serveOrder.every((g, i) => g === i)).toBe(false);
      });
    }
  });
  it("scores a right order in any item order", () => {
    const g = { id: "x", shape: "circle" as const, colour: "#fff", colourName: "x", wants: ["tea" as const, "cake" as const] };
    expect(sameOrder(g.wants, ["cake", "tea"])).toBe(true);
    expect(scoreServe(g, ["cake", "tea"], 0).points).toBe(100);
    expect(scoreServe(g, ["cake", "tea"], 3).points).toBe(130);
    expect(scoreServe(g, ["cake", "coffee"], 3).points).toBe(0);
    expect(perfectBonus(4)).toBe(200);
  });
});
