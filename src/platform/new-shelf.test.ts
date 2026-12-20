import { describe, expect, it } from "vitest";
import { NEW_BATCHES, newShelf, type NewBatch } from "./new-games";
import { gameById } from "@/games/registry";

const cats: Record<string, string> = { a1: "memory", a2: "memory", a3: "memory", b1: "logic", b2: "logic", c1: "words", z1: "arcade", z2: "arcade" };
const lookup = (id: string) => (cats[id] ? { id, category: cats[id] } : undefined);
const batches: NewBatch[] = [
  { since: "2026-12-01", until: "2026-12-31", ids: ["a1", "a2", "a3", "b1", "b2", "c1", "ghost"] },
  { since: "2026-12-10", until: "2026-12-31", ids: ["z1", "z2"] },
  { since: "2026-11-01", until: "2026-11-20", ids: ["old"] },
];

describe("newShelf", () => {
  it("puts the newest batch first and deals categories in turn", () => {
    const s = newShelf("2026-12-15", lookup, new Set(), new Set(), batches);
    expect(s.total).toBe(8);
    expect(s.untried.slice(0, 2).map((g) => g.category)).toEqual(["arcade", "arcade"]);
    const rest = s.untried.slice(2, 5).map((g) => g.category);
    expect(new Set(rest).size).toBe(3); // one of each before any repeats
  });

  it("moves played games to the back and counts them, skipping today's set", () => {
    const s = newShelf("2026-12-15", lookup, new Set(["a1", "z1"]), new Set(["c1"]), batches);
    expect(s.untried.map((g) => g.id)).not.toContain("a1");
    expect(s.tried.map((g) => g.id).sort()).toEqual(["a1", "z1"]);
    expect(s.untried.map((g) => g.id)).not.toContain("c1");
    expect(s.triedCount).toBe(2);
  });

  it("rotates by day but keeps every game exactly once", () => {
    const d1 = newShelf("2026-12-15", lookup, new Set(), new Set(), batches).untried.map((g) => g.id);
    const d2 = newShelf("2026-12-16", lookup, new Set(), new Set(), batches).untried.map((g) => g.id);
    expect(d1).not.toEqual(d2);
    expect([...d1].sort()).toEqual([...d2].sort());
    expect(new Set(d1).size).toBe(d1.length);
  });

  it("is empty when no batch is current", () => {
    expect(newShelf("2027-03-01", lookup, new Set(), new Set(), batches).total).toBe(0);
  });

  it("every id in the real batches is a live game", () => {
    for (const b of NEW_BATCHES) for (const id of b.ids) expect(gameById(id)?.status, id).toBe("live");
  });
});
