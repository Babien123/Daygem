import { describe, expect, it } from "vitest";
import { LIVE_GAMES, gameById } from "@/games/registry";
import { FLAWLESS_AT, perfectRuns, permanentAchievements } from "./achievements";
import { addDays, MAX_SECONDS, MAX_SET_SECONDS, REPEAT_DAYS, suggestWeek } from "./auto-fill";
import { DAILY_POOL } from "./daily-pool";
import { isNewGame, NEW_BATCHES, newGameIds } from "./new-games";
import type { GameResult } from "./types";

describe("new games", () => {
  it("every new id is a live game", () => {
    for (const b of NEW_BATCHES) for (const id of b.ids) expect(gameById(id)?.status, id).toBe("live");
  });
  it("only counts inside the batch's window", () => {
    expect(isNewGame("pairs", "2026-12-20")).toBe(true);
    expect(isNewGame("pairs", "2026-12-18")).toBe(false);
    expect(isNewGame("pairs", "2027-02-01")).toBe(false);
    expect(isNewGame("echo", "2026-12-20")).toBe(false);
    expect(newGameIds("2026-12-25").size).toBe(123); // 50 + 13 strategy/arcade + 57 (PR 30) + 3 flag games
  });
});

describe("perfect runs", () => {
  const run = (i: number, perfect: boolean): GameResult => ({
    gameId: "outline", mode: "practice", seed: `s${i}`, score: 100, rounds: [], durationMs: 1, finishedAt: `2026-12-20T10:0${i}:00Z`, ...(perfect ? { perfect: true as const } : {}),
  });
  const ctx = (results: GameResult[]) => ({ results, today: 10, todayKey: "2026-12-20", player: { name: "", friends: [], leagues: [] } as never, league: null });
  it("counts only runs the game called perfect", () => {
    expect(perfectRuns([run(1, true), run(2, false)]).length).toBe(1);
  });
  it("Flawless unlocks at five perfect runs", () => {
    const four = [1, 2, 3, 4].map((i) => run(i, true));
    const a4 = permanentAchievements(ctx(four)).find((a) => a.id === "flawless")!;
    expect(a4.done).toBe(false);
    expect(a4.progress).toBe(4);
    const a5 = permanentAchievements(ctx([...four, run(5, true)])).find((a) => a.id === "flawless")!;
    expect(a5.done).toBe(true);
    expect(a5.goal).toBe(FLAWLESS_AT);
  });
});

describe("fill the coming week", () => {
  const base = { start: "2027-01-04", days: 7, games: LIVE_GAMES, known: () => undefined, locked: () => false, dailyPool: DAILY_POOL };
  const cat = (id: string) => gameById(id)!.category;
  const dur = (id: string) => gameById(id)!.durationSec;

  it("gives geography, memory and another quick category every day, without repeats", () => {
    const week = suggestWeek(base);
    expect(week).toHaveLength(7);
    const seen = new Set<string>();
    week.forEach((d, i) => {
      expect(d.dateKey).toBe(addDays(base.start, i));
      expect(cat(d.games[0])).toBe("geography");
      expect(cat(d.games[1])).toBe("memory");
      expect(["geography", "memory", "sound"]).not.toContain(cat(d.games[2]));
      expect(d.games.reduce((a, id) => a + dur(id), 0)).toBeLessThanOrEqual(MAX_SET_SECONDS);
      for (const id of d.games) {
        expect(dur(id)).toBeLessThanOrEqual(MAX_SECONDS);
        expect(seen.has(id), id).toBe(false);
        seen.add(id);
      }
      if (i > 0) expect(cat(d.games[2])).not.toBe(cat(week[i - 1]!.games[2]));
    });
  });

  it("is the same on every load and keeps hand-picked days", () => {
    expect(suggestWeek(base)).toEqual(suggestWeek(base));
    const picked = ["outline", "echo", "flinch"];
    const week = suggestWeek({ ...base, known: (d) => (d === "2027-01-06" ? picked : undefined), locked: (d) => d === "2027-01-06" });
    expect(week[2]).toEqual({ dateKey: "2027-01-06", games: picked, kept: true });
    expect(week.filter((d) => !d.kept).flatMap((d) => d.games)).not.toContain("outline");
  });

  it("avoids games from the last two weeks", () => {
    const recent = ["landmass", "echo", "flinch"];
    const week = suggestWeek({ ...base, known: (d) => (d === addDays(base.start, -(REPEAT_DAYS - 1)) ? recent : undefined) });
    expect(week.flatMap((d) => d.games)).not.toContain("landmass");
  });

  it("prefers games players come back to", () => {
    const stats = new Map([["warmer", { players: 100, repeatPlayers: 90, dailyStarted: 100, dailyFinished: 98 }]]);
    let hits = 0;
    for (let w = 0; w < 20; w++) if (suggestWeek({ ...base, start: addDays(base.start, w * 7), stats }).some((d) => d.games.includes("warmer"))) hits++;
    expect(hits).toBeGreaterThan(8);
  });
});

describe("Flag expert", () => {
  it("counts each flag theme once across the three flag games, World included", async () => {
    const { flagThemesDone } = await import("./achievements");
    const { FLAG_THEMES } = await import("@/games/flags/theme-list");
    const r = (gameId: string, theme: string | undefined, score = 500) => ({ gameId, mode: "practice" as const, seed: "x", score, rounds: [], durationMs: 1, finishedAt: "2026-12-21T10:00:00Z", ...(theme ? { theme } : {}) });
    const some = [r("flags", undefined), r("flagrush", "europe"), r("findflag", "europe"), r("findflag", "islands", 0), r("outline", "asia")];
    expect([...flagThemesDone(some)].sort()).toEqual(["europe", "world"]);
    const all = FLAG_THEMES.map((t, i) => r(["flags", "flagrush", "findflag"][i % 3]!, t.id === "world" ? undefined : t.id));
    expect(flagThemesDone(all).size).toBe(FLAG_THEMES.length);
  });
});
