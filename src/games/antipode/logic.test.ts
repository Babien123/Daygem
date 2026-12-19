import { describe, expect, it } from "vitest";
import { distanceKm } from "@/games/pinpoint/logic";
import { antipodeOf, createRounds, ROUNDS, scoreAnswer, whereText } from "./logic";

describe("antipode", () => {
  it("six cities from six countries, the first two land on land", () => {
    for (const seed of ["a", "b", "c", "2026-12-19", "daily:3"]) {
      const rs = createRounds(seed);
      expect(rs).toHaveLength(ROUNDS);
      expect(new Set(rs.map((r) => r.city.country)).size).toBe(ROUNDS);
      expect(rs[0]!.fact.land).toBeTruthy();
      expect(rs[1]!.fact.land).toBeTruthy();
      expect(createRounds(seed).map((r) => r.city.name)).toEqual(rs.map((r) => r.city.name));
    }
  });
  it("an antipode is half the Earth's circumference away", () => {
    const r = createRounds("a")[0]!;
    expect(distanceKm([r.city.lon, r.city.lat], antipodeOf(r.city))).toBeGreaterThan(20_000);
  });
  it("Madrid comes out in New Zealand", () => {
    const madrid = { name: "Madrid", country: "Spain", lat: 40.42, lon: -3.7, tier: 1 as const };
    const [lon, lat] = antipodeOf(madrid);
    expect(lat).toBeCloseTo(-40.42);
    expect(lon).toBeCloseTo(176.3);
  });
  it("scores: exact is 800, far is 0, combo only on target", () => {
    const r = createRounds("a")[0]!;
    expect(scoreAnswer(r, antipodeOf(r.city), 500, 0).points).toBe(800);
    expect(scoreAnswer(r, antipodeOf(r.city), 500, 3).points).toBe(1040);
    expect(scoreAnswer(r, [r.city.lon, r.city.lat], 500, 3).points).toBe(0);
    expect(scoreAnswer(r, null, 500, 3).points).toBe(0);
  });
  it("describes where you come out", () => {
    for (const r of createRounds("b")) expect(whereText(r.fact)).toMatch(/^(In |Open ocean)/);
  });
});
