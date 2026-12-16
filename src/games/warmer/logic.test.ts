import { describe, expect, it } from "vitest";
import { bearing, borderDistanceKm, COUNTRIES, findCountry, heatOf, pickTarget, scoreFor, suggest } from "./logic";

const c = (n: string) => findCountry(n)!;

describe("warmer data and distances", () => {
  it("has the whole world, with sensible targets", () => {
    expect(COUNTRIES.length).toBeGreaterThan(170);
    expect(COUNTRIES.filter((x) => x.target).length).toBeGreaterThan(120);
    expect(c("Sweden").target).toBe(true);
  });

  it("treats neighbours as touching and measures the rest border to border", () => {
    expect(borderDistanceKm(c("Sweden"), c("Norway"))).toBe(0);
    expect(borderDistanceKm(c("France"), c("Spain"))).toBe(0);
    const swePol = borderDistanceKm(c("Sweden"), c("Poland"));
    expect(swePol).toBeGreaterThan(80);
    expect(swePol).toBeLessThan(300);
    const auBr = borderDistanceKm(c("Australia"), c("Brazil"));
    expect(auBr).toBeGreaterThan(9000);
  });

  it("points the arrow the right way", () => {
    const b = bearing(c("Sweden").c, c("Italy").c);
    expect(b).toBeGreaterThan(150);
    expect(b).toBeLessThan(210);
    const e = bearing(c("Spain").c, c("China").c);
    expect(e).toBeGreaterThan(40);
    expect(e).toBeLessThan(90);
  });

  it("is hotter when closer", () => {
    expect(heatOf(0)).toBe(1);
    expect(heatOf(500)).toBeGreaterThan(heatOf(2000));
    expect(heatOf(20000)).toBe(0);
  });
});

describe("warmer names", () => {
  it("accepts common names, aliases and missing accents", () => {
    expect(c("usa").label).toBe("United States");
    expect(c("UK").label).toBe("United Kingdom");
    expect(c("cote d'ivoire").name).toBe("Côte d'Ivoire");
    expect(c("Bosnia").label).toBe("Bosnia and Herzegovina");
    expect(findCountry("Atlantis")).toBeNull();
  });

  it("suggests as you type and hides countries already guessed", () => {
    expect(suggest("swe", new Set()).map((x) => x.label)).toContain("Sweden");
    expect(suggest("swe", new Set(["Sweden"])).map((x) => x.label)).not.toContain("Sweden");
    expect(suggest("guinea", new Set()).length).toBeGreaterThanOrEqual(3);
  });
});

describe("warmer game", () => {
  it("picks the same target for the same seed", () => {
    expect(pickTarget("x").name).toBe(pickTarget("x").name);
    const seen = new Set(Array.from({ length: 50 }, (_, i) => pickTarget(`s${i}`).name));
    expect(seen.size).toBeGreaterThan(30);
  });

  it("scores fewer guesses higher", () => {
    expect(scoreFor(1, true)).toBe(1000);
    expect(scoreFor(5, true)).toBe(656);
    expect(scoreFor(40, true)).toBe(100);
    expect(scoreFor(3, false)).toBe(0);
  });
});
