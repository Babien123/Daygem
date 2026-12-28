import { describe, expect, it } from "vitest";
import { CATEGORIES } from "./categories";
import { DAILY_POOL } from "./daily-pool";
import { LIVE_GAMES } from "@/games/registry";
import { gamesForPuzzle, setForPuzzle } from "./schedule";
import { dateKeyForPuzzle, nextThemeDay, puzzlesOfWeek, themeFor, themeRotationFor, THEME_ORDER, weekdayOf, weekOf } from "./theme";
import { FIXED_DAILY, fixedTrioFor } from "./fixed-daily";
import { dailySetFor, puzzleNumberFor, themeSetFor } from "./daily";
import { DAILY_GAMES } from "@/games/registry";

describe("daily pool", () => {
  it("only names live games, with enough for the featured slots", () => {
    for (const id of DAILY_POOL) expect(LIVE_GAMES.some((g) => g.id === id), id).toBe(true);
    const cat = (c: string) => DAILY_POOL.filter((id) => LIVE_GAMES.find((g) => g.id === id)!.category === c).length;
    expect(cat("geography")).toBeGreaterThanOrEqual(2);
    expect(cat("memory")).toBeGreaterThanOrEqual(2);
    expect(new Set(DAILY_POOL).size).toBe(DAILY_POOL.length);
  });
  it("ordinary days only use pool games, never repeat a category, and always have a geography game", () => {
    for (let p = 1; p < 300; p++) {
      if (themeRotationFor(p)) continue;
      const ids = dailySetFor(p, DAILY_GAMES).map((s) => s.gameId!);
      expect(ids.every((id) => DAILY_POOL.includes(id))).toBe(true);
      const cats = ids.map((id) => LIVE_GAMES.find((g) => g.id === id)!.category);
      expect(new Set(cats).size).toBe(3);
      expect(cats[0]).toBe("geography");
    }
  });
});

describe("theme days", () => {
  it("dates line up with the calendar", () => {
    expect(dateKeyForPuzzle(1)).toBe("2026-12-15");
    expect(weekdayOf(1)).toBe(2); // Tuesday
    expect(dateKeyForPuzzle(6)).toBe("2026-12-20");
    expect(weekdayOf(6)).toBe(0); // Sunday
    expect(weekOf(6)).toBe(weekOf(1));
    expect(weekOf(7)).toBe(weekOf(1) + 1); // Monday starts a new week
    expect(puzzlesOfWeek(2)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it("is every Sunday, cycling through every category", () => {
    expect(themeRotationFor(6)).toBe(THEME_ORDER[0]);
    expect(themeRotationFor(13)).toBe(THEME_ORDER[1]);
    expect(themeRotationFor(5)).toBeNull();
    expect(new Set(THEME_ORDER).size).toBe(CATEGORIES.length);
  });
  it("fills all three slots with different games of the theme", () => {
    for (let k = 0; k < 26; k++) {
      const p = 6 + 7 * k;
      const theme = themeRotationFor(p)!;
      const slots = themeSetFor(p, theme, LIVE_GAMES);
      const ids = slots.map((s) => s.gameId!);
      expect(ids).toHaveLength(3);
      expect(new Set(ids).size).toBe(3);
      for (const id of ids) expect(LIVE_GAMES.find((g) => g.id === id)!.category).toBe(theme);
      expect(slots.every((s) => s.seed === `daily:${p}:${s.gameId}`)).toBe(true);
    }
  });
});

describe("fixed Daily Set", () => {
  const from = puzzleNumberFor(FIXED_DAILY.from);
  const cat = (id: string) => LIVE_GAMES.find((g) => g.id === id)?.category;
  it("only names live games, geography then memory then reaction", () => {
    const trios = [...FIXED_DAILY.trios, ...Object.values(FIXED_DAILY.overrides)];
    for (const t of trios) {
      for (const id of t) expect(cat(id), id).toBeDefined();
      expect(new Set(t).size).toBe(3);
    }
    for (const t of FIXED_DAILY.trios) expect(t.map(cat)).toEqual(["geography", "memory", "reaction"]);
  });
  it("starts 2026-12-18 with Outline, Echo, Flinch and alternates with Shape Rush, Afterimage, Pop", () => {
    expect(from).toBe(4);
    expect(gamesForPuzzle(4)).toEqual(["outline", "echo", "flinch"]);
    expect(gamesForPuzzle(5)).toEqual(["shaperush", "afterimage", "pop"]);
    expect(gamesForPuzzle(6)).toEqual(["outline", "echo", "flinch"]);
    expect(gamesForPuzzle(7)).toEqual(["shaperush", "afterimage", "pop"]);
    const { slots, theme } = setForPuzzle(6); // a Sunday: no theme while the fixed set is on
    expect(theme).toBeNull();
    expect(themeFor(6)).toBeNull();
    expect(nextThemeDay(4)).toBeNull();
    expect(slots.every((s) => s.seed === `daily:6:${s.gameId}`)).toBe(true);
  });
  it("leaves the days already played as they were", () => {
    expect([1, 2, 3].map(gamesForPuzzle)).toEqual([
      ["borders", "afterimage", "linkword"],
      ["truescale", "lastorders", "exactchange"],
      ["warmer", "echo", "thread"],
    ]);
    const start = puzzleNumberFor(FIXED_DAILY.rotationFrom);
    for (let p = 4; p < start; p++) expect(gamesForPuzzle(p)).toEqual(FIXED_DAILY.trios[p % 2]);
  });
  it("then plays only approved games, each as rarely as the lists allow", () => {
    const { geography, memory, third } = FIXED_DAILY.rotation;
    expect([...geography, ...memory, ...third].sort()).toEqual([...DAILY_POOL].sort());
    expect(geography.every((id) => cat(id) === "geography")).toBe(true);
    expect(memory.every((id) => cat(id) === "memory")).toBe(true);
    const start = puzzleNumberFor(FIXED_DAILY.rotationFrom);
    const days = Array.from({ length: 400 }, (_, i) => gamesForPuzzle(start + i));
    days.forEach((d, i) => {
      expect(new Set(d.map(cat)).size).toBe(3);
      expect(d.every((id) => DAILY_POOL.includes(id))).toBe(true);
      if (!i) return;
      expect(cat(d[2]!)).not.toBe(cat(days[i - 1]![2]!));
      // Nothing from the last two days comes back.
      const recent = [...days[i - 1]!, ...(days[i - 2] ?? [])];
      expect(d.some((id) => recent.includes(id)), `day ${i}`).toBe(false);
    });
    expect(new Set(days.slice(0, 16).map((d) => d[2])).size).toBe(16);
    expect(new Set(days.map((d) => `${d[0]} ${d[2]}`)).size).toBe(geography.length * third.length);
    // The first new day doesn't repeat the day before it.
    expect(days[0]!.some((id) => gamesForPuzzle(start - 1).includes(id))).toBe(false);
  });
});

describe("admin-picked Daily Sets", () => {
  it("win over the fixed list for their date, and a bad pick is dropped", async () => {
    const { setPicks } = await import("./daily-picks");
    const { cleanPicks } = await import("./pick-rules");
    try {
      setPicks(cleanPicks({ "2026-12-19": ["borders", "hue", "tint"], "2026-12-21": ["borders", "borders", "tint"], "2026-12-22": ["nope", "hue", "tint"] }));
      expect(gamesForPuzzle(5)).toEqual(["borders", "hue", "tint"]);
      expect(gamesForPuzzle(7)).toEqual(["shaperush", "afterimage", "pop"]); // duplicate: ignored
      expect(gamesForPuzzle(8)).toEqual(["outline", "echo", "flinch"]); // unknown game: ignored
      setPicks(cleanPicks({ "2026-12-27": ["borders", "hue", "tint"] }));
      expect(themeFor(13)).toBeNull();
    } finally {
      setPicks({});
    }
    expect(gamesForPuzzle(5)).toEqual(["shaperush", "afterimage", "pop"]);
  });
});
