import { describe, expect, it } from "vitest";
import { COUNTRIES } from "@/games/landmass/logic";
import { continentOf, createDeck, HARD_FROM, scorePick } from "./logic";

describe("shape rush", () => {
  it("every country once, answer always among two different options", () => {
    const d = createDeck("2026-12-17");
    expect(d).toHaveLength(COUNTRIES.length);
    expect(new Set(d.map((c) => c.country.name)).size).toBe(COUNTRIES.length);
    for (const c of d) {
      expect(c.options).toContain(c.country);
      expect(c.options[0]).not.toBe(c.options[1]);
    }
    for (const c of d.slice(0, HARD_FROM)) expect(c.country.area).toBeGreaterThanOrEqual(400_000);
  });
  it("later decoys share the continent when they can", () => {
    const d = createDeck("b");
    const same = d.slice(HARD_FROM).filter((c) => continentOf(c.options[0]) === continentOf(c.options[1]) && continentOf(c.country));
    expect(same.length).toBeGreaterThan(d.length * 0.6);
  });
  it("scores", () => {
    const c = createDeck("a")[0]!;
    const other = c.options.find((o) => o !== c.country)!;
    expect(scorePick(c, c.country, 300, 0).points).toBe(160);
    expect(scorePick(c, other, 300, 0).points).toBe(0);
  });
});
