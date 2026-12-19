import { describe, expect, it } from "vitest";
import { CITIES, COUNTRIES, LANDMARKS } from "./data";
import { createRounds, ROUNDS, scoreRound } from "./logic";

describe("landmarks", () => {
  it("data is consistent", () => {
    expect(new Set(LANDMARKS.map((l) => l.name)).size).toBe(LANDMARKS.length);
    for (const l of LANDMARKS) {
      expect(COUNTRIES[l.country], l.name).toBeDefined();
      expect(l.name.includes(l.country)).toBe(false);
      if (l.trap) {
        expect(COUNTRIES[l.trap], `${l.name} trap`).toBeDefined();
        expect(l.trap).not.toBe(l.country);
      }
      if (l.city) {
        expect(CITIES[l.country], l.name).toContain(l.city);
        expect(CITIES[l.country]!.length).toBeGreaterThanOrEqual(3);
        expect(l.name.includes(l.city)).toBe(false);
      }
    }
    for (const t of [1, 2, 3]) expect(LANDMARKS.filter((l) => l.tier === t).length).toBeGreaterThan(20);
  });
  it("rounds are valid and varied", () => {
    for (let s = 0; s < 300; s++) {
      const rounds = createRounds(`s${s}`);
      expect(rounds).toHaveLength(ROUNDS);
      expect(new Set(rounds.map((r) => r.landmark.name)).size).toBe(ROUNDS);
      expect(new Set(rounds.map((r) => r.landmark.country)).size).toBe(ROUNDS);
      expect(rounds.filter((r) => r.cities.length).length).toBeGreaterThanOrEqual(3);
      for (const r of rounds) {
        expect(new Set(r.countries).size).toBe(4);
        expect(r.countries).toContain(r.landmark.country);
        if (r.landmark.trap) expect(r.countries).toContain(r.landmark.trap);
        if (r.landmark.city) {
          expect(new Set(r.cities).size).toBe(3);
          expect(r.cities).toContain(r.landmark.city);
        } else expect(r.cities).toEqual([]);
      }
    }
  });
  it("scores country, speed, city and combo", () => {
    const r = createRounds("x").find((x) => x.cities.length)!;
    expect(scoreRound(r, r.landmark.country, 500, r.landmark.city!, 0).points).toBe(300);
    expect(scoreRound(r, r.landmark.country, 500, "Nowhere", 4).points).toBe(200);
    expect(scoreRound(r, "Nowhere", 500, null, 4).points).toBe(0);
    expect(scoreRound(r, r.landmark.country, 500, r.landmark.city!, 5).points).toBe(450);
  });
});
