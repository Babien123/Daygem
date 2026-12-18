import { describe, expect, it } from "vitest";
import { ATLAS, ATLAS_BY_NAME, WORLD } from "@/games/kit/atlas";
import { createDeck, LANDLOCKED, PLAIN_COAST, scoreCall, SNEAKY_COAST } from "./logic";

const world = new Set(WORLD.countries.map((c) => c.name));

describe("landlocked", () => {
  it("every name is on the map and in exactly one list", () => {
    const all = [...LANDLOCKED, ...SNEAKY_COAST, ...PLAIN_COAST];
    expect(new Set(all).size).toBe(all.length);
    for (const n of all) {
      expect(world.has(n), n).toBe(true);
      expect(ATLAS_BY_NAME.has(n), n).toBe(true);
    }
  });
  it("a landlocked country's neighbours are all on land; Caspian states are not asked", () => {
    for (const n of ["Kazakhstan", "Turkmenistan", "Azerbaijan"]) expect([...LANDLOCKED, ...SNEAKY_COAST, ...PLAIN_COAST] as string[]).not.toContain(n);
    // Every landlocked country has land neighbours on this map (no islands slipped in).
    for (const n of LANDLOCKED) expect(ATLAS_BY_NAME.get(n)!.nb.length, n).toBeGreaterThan(0);
    expect(ATLAS.length).toBeGreaterThan(150);
  });
  it("deck: warm-up first, about half landlocked, no repeats close together", () => {
    for (const seed of ["a", "b", "c", "2026-12-19"]) {
      const d = createDeck(seed);
      expect(d.length).toBeGreaterThanOrEqual(60);
      const share = d.filter((c) => c.landlocked).length / d.length;
      expect(share).toBeGreaterThan(0.35);
      expect(share).toBeLessThan(0.65);
      for (let i = 0; i < d.length; i++) for (let j = i + 1; j < Math.min(d.length, i + 10); j++) expect(d[i]!.name === d[j]!.name).toBe(false);
      for (const c of d) expect((LANDLOCKED as readonly string[]).includes(c.name)).toBe(c.landlocked);
    }
  });
  it("scores", () => {
    const c = { name: "Bolivia", landlocked: true };
    expect(scoreCall(c, true, 100, 0).points).toBe(160);
    expect(scoreCall(c, false, 100, 3).points).toBe(0);
  });
});
