import { describe, expect, it } from "vitest";
import { bestGhost, dayPoints, friendMember, GROUP_SIZE, leagueState, makeReference, privateTable, rivalsFor, weekTable, youMember } from "./league";
import { gamesForPuzzle } from "./schedule";
import type { GameResult } from "./types";

const res = (puzzle: number, gameId: string, score: number): GameResult => ({
  gameId, mode: "daily", seed: `daily:${puzzle}:${gameId}`, puzzle, score, rounds: [], durationMs: 60000, finishedAt: "2026-12-16T10:00:00Z",
});
const playDay = (p: number, score: number) => gamesForPuzzle(p).map((g) => res(p, g, score));

describe("league points", () => {
  it("shares 0..100 per game by players beaten", () => {
    const g = gamesForPuzzle(2);
    const a = { id: "a", name: "A", kind: "friend" as const, score: (_p: number, x: string) => (x === g[0] ? 300 : null) };
    const b = { id: "b", name: "B", kind: "friend" as const, score: (_p: number, x: string) => (x === g[0] ? 100 : null) };
    const c = { id: "c", name: "C", kind: "friend" as const, score: () => null };
    const pts = dayPoints([a, b, c], 2);
    expect(pts.get("a")).toBe(100);
    expect(pts.get("b")).toBe(0);
    expect(pts.has("c")).toBe(false);
  });
  it("counts the best five days of a week", () => {
    const you = youMember([1, 2, 3, 4, 5, 6].flatMap((p) => playDay(p, 500)), "Me");
    const rows = weekTable([you], 3, 6);
    expect(rows[0]!.daysPlayed).toBe(5);
    expect(rows[0]!.total).toBe(5 * 300);
  });
});

describe("practice rivals", () => {
  it("are stable for a week and tier, and sized to fill a group", () => {
    const ref = makeReference([]);
    const a = rivalsFor(100, 0, ref, 5, 1);
    const b = rivalsFor(100, 0, ref, 5, 1);
    expect(a).toHaveLength(GROUP_SIZE - 1);
    expect(a.map((m) => m.name)).toEqual(b.map((m) => m.name));
    const g = gamesForPuzzle(3)[0]!;
    expect(a.map((m) => m.score(3, g))).toEqual(b.map((m) => m.score(3, g)));
  });
  it("play at your level: their scores scale with your own", () => {
    const g = gamesForPuzzle(2)[0]!;
    const low = makeReference([res(1, g, 100)]);
    const high = makeReference([res(1, g, 10000)]);
    const avg = (ref: typeof low) => {
      const s = rivalsFor(5, 0, ref, 2, 1).map((m) => m.score(2, g)).filter((x): x is number => x !== null);
      return s.reduce((a, b) => a + b, 0) / s.length;
    };
    expect(avg(high) / avg(low)).toBeGreaterThan(50);
  });
  it("don't play days that haven't happened", () => {
    const rivals = rivalsFor(5, 0, makeReference([]), 2, 1);
    expect(rivals.every((m) => m.score(3, "echo") === null)).toBe(true);
  });
});

describe("league state", () => {
  it("places you in a 25-player group and moves you up after a dominant week", () => {
    // Week of puzzles 1..6 (Tue..Sun): get much better every day.
    const great = [1, 2, 3, 4, 5, 6].flatMap((p) => playDay(p, 10 ** (p + 4)));
    const s = leagueState(great, "Me", 9, new Date("2026-12-23T12:00:00"));
    expect(s.history[0]).toMatchObject({ moved: "up", rank: 1 });
    expect(s.tier).toBe(1);
    expect(s.rows).toHaveLength(GROUP_SIZE);
  });
  it("doesn't move inactive players", () => {
    const s = leagueState([], "Me", 9, new Date("2026-12-23T12:00:00"));
    expect(s.history[0]).toMatchObject({ moved: "idle" });
    expect(s.tier).toBe(0);
  });
});

describe("private leagues and ghosts", () => {
  it("ranks friends from their codes", () => {
    const g = gamesForPuzzle(2);
    const friend = { id: "f1", name: "Sam", at: "2026-12-16T00:00:00Z", days: { 2: { [g[0]!]: 9999 } } };
    const rows = privateTable([res(2, g[0]!, 10)], "Me", [friend], ["f1"], 2);
    expect(rows.map((r) => r.member.name)).toEqual(["Sam", "Me"]);
    expect(friendMember(friend).score(2, g[0]!)).toBe(9999);
  });
  it("picks the best of yesterday's runs as the ghost", () => {
    const g = gamesForPuzzle(1)[0]!;
    const friend = { id: "f1", name: "Sam", at: "x", days: { 1: { [g]: 10_000_000 } } };
    expect(bestGhost([res(1, g, 5)], "Me", [friend], 1, 2, g)).toMatchObject({ name: "Sam", score: 10_000_000 });
    const solo = bestGhost([res(1, g, 99_999_999)], "Me", [], 1, 2, g);
    expect(solo).toMatchObject({ kind: "you", score: 99_999_999 });
    expect(bestGhost([], "Me", [], 0, 2, g)).toBeNull();
  });
});
