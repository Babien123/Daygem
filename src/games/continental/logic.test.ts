import { describe, expect, it } from "vitest";
import { ATLAS_BY_NAME } from "@/games/kit/atlas";
import { createDeck, POOL, scorePick } from "./logic";

describe("continental", () => {
  it("knows its continents and skips the ambiguous ones", () => {
    expect(ATLAS_BY_NAME.get("Sweden")!.cont).toBe("Europe");
    expect(ATLAS_BY_NAME.get("Panama")!.cont).toBe("North America");
    expect(ATLAS_BY_NAME.get("Papua New Guinea")!.cont).toBe("Oceania");
    expect(ATLAS_BY_NAME.get("Indonesia")!.cont).toBe("Asia");
    for (const n of ["Russia", "Turkey", "Kazakhstan", "Georgia", "Cyprus"]) expect(POOL.find((c) => c.name === n)).toBeUndefined();
    expect(POOL.length).toBeGreaterThan(150);
  });
  it("a deck holds every country once, big ones first, and is the same for everyone", () => {
    const d = createDeck("2026-12-17");
    expect(d).toHaveLength(POOL.length);
    expect(new Set(d.map((c) => c.name)).size).toBe(POOL.length);
    for (const c of d.slice(0, 8)) expect(c.area).toBeGreaterThanOrEqual(500_000);
    expect(createDeck("2026-12-17").map((c) => c.name)).toEqual(d.map((c) => c.name));
    expect(createDeck("2026-12-18").map((c) => c.name)).not.toEqual(d.map((c) => c.name));
  });
  it("scores", () => {
    const se = ATLAS_BY_NAME.get("Sweden")!;
    expect(scorePick(se, "Europe", 300, 0).points).toBe(160);
    expect(scorePick(se, "Europe", 5000, 5).points).toBe(150);
    expect(scorePick(se, "Asia", 300, 5).points).toBe(0);
  });
});
