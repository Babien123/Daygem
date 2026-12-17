import { describe, expect, it } from "vitest";
import { ATLAS_BY_NAME } from "@/games/kit/atlas";
import { CANDIDATES, createRounds, ROUNDS, scoreRound } from "./logic";

describe("borders", () => {
  it("has enough countries to ask about, all with real, nearby neighbours", () => {
    expect(CANDIDATES.length).toBeGreaterThan(50);
    const de = CANDIDATES.find((c) => c.country.name === "Germany");
    expect(de?.neighbours.map((n) => n.name)).toEqual(["Austria", "Belgium", "Czechia", "Denmark", "France", "Netherlands", "Poland", "Switzerland"]);
    expect(de?.given.map((n) => n.name)).toEqual(["Luxembourg"]);
    // French Guiana makes France border Brazil on the map: overseas borders are left out.
    expect(CANDIDATES.find((c) => c.country.name === "Brazil")).toBeUndefined();
  });
  it("neighbours are symmetric", () => {
    for (const c of CANDIDATES) for (const n of c.neighbours) expect(ATLAS_BY_NAME.get(n.name)!.nb).toContain(c.country.name);
  });
  it("six different countries per day, deterministic", () => {
    for (const seed of ["a", "b", "2026-12-17"]) {
      const rs = createRounds(seed);
      expect(rs).toHaveLength(ROUNDS);
      expect(new Set(rs.map((r) => r.country.name)).size).toBe(ROUNDS);
      expect(createRounds(seed).map((r) => r.country.name)).toEqual(rs.map((r) => r.country.name));
    }
  });
  it("scores found neighbours, and a clear pays bonus, speed and combo", () => {
    const r = createRounds("a")[0]!;
    const n = r.neighbours.length;
    expect(scoreRound(r, 1, 3, 0, 0).points).toBe(60);
    const clear = scoreRound(r, n, 0, 2500, 0);
    expect(clear.points).toBe(n * 60 + 120 + 240);
    expect(scoreRound(r, n, 0, 2500, 2).points).toBe(Math.round((n * 60 + 360) * 1.2));
  });
});
