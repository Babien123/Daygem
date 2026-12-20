import { describe, expect, it } from "vitest";
import { SETS } from "./data";
import { createRounds, matchMember, norm, ROUNDS, scoreRound } from "./logic";

const membersOf = (i: number) => SETS[i]!.members.map((m) => ({ name: m[0]!, keys: [...new Set(m.map(norm))] }));

describe("rollcall", () => {
  it("has clean sets where every answer names exactly one member", () => {
    expect(SETS.length).toBeGreaterThanOrEqual(70);
    expect(SETS.reduce((t, s) => t + s.members.length, 0)).toBeGreaterThanOrEqual(350);
    expect(new Set(SETS.map((s) => s.label)).size).toBe(SETS.length);
    const problems: string[] = [];
    SETS.forEach((set, si) => {
      if (set.members.length < 3) problems.push(`${set.label}: too small`);
      const members = membersOf(si);
      const keys = members.flatMap((m, i) => m.keys.map((k) => [k, i] as const));
      for (const [k, i] of keys) {
        if (!k) problems.push(`${set.label}: empty key`);
        if (keys.some(([k2, j]) => k2 === k && j !== i)) problems.push(`${set.label}: ${k} names two members`);
        // Every accepted answer, typed exactly, finds its own member.
        if (matchMember(members, k) !== i) problems.push(`${set.label}: ${k} does not find its member`);
      }
    });
    expect(problems).toEqual([]);
  }, 30_000);
  it("forgives small slips but not wild guesses", () => {
    const planets = membersOf(SETS.findIndex((s) => s.label.startsWith("The planets")));
    expect(planets[matchMember(planets, "Jupitr")]!.name).toBe("Jupiter");
    expect(planets[matchMember(planets, "  NEPTUNE ")]!.name).toBe("Neptune");
    expect(matchMember(planets, "Pluto")).toBe(-1);
    expect(matchMember(planets, "Mar")).toBe(-1);
    const abba = membersOf(SETS.findIndex((s) => s.label === "ABBA"));
    expect(abba[matchMember(abba, "Björn")]!.name).toBe("Björn");
    expect(abba[matchMember(abba, "bjorn")]!.name).toBe("Björn");
  });
  it("deals eight different sets, the last three with two absentees", () => {
    for (let i = 0; i < 200; i++) {
      const rounds = createRounds(`s${i}`);
      expect(rounds).toHaveLength(ROUNDS);
      expect(new Set(rounds.map((r) => r.label)).size).toBe(ROUNDS);
      rounds.forEach((r, k) => {
        expect(r.missing).toHaveLength(k >= ROUNDS - 3 ? 2 : 1);
        expect(new Set(r.missing).size).toBe(r.missing.length);
        for (const m of r.missing) expect(r.members[m]).toBeDefined();
      });
    }
  });
  it("scores names, hints, guesses and combo", () => {
    expect(scoreRound([1000], [false], 0, 0).points).toBe(150);
    expect(scoreRound([1000], [false], 0, 2).points).toBe(180);
    expect(scoreRound([1000], [true], 0, 2).points).toBe(75);
    expect(scoreRound([1000], [false], 2, 2).points).toBe(130);
    expect(scoreRound([null], [false], 0, 2).points).toBe(0);
    expect(scoreRound([1000, null], [false, false], 0, 0, 50_000).found).toBe(1);
  });
});
