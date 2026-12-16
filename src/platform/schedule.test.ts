import { describe, expect, it } from "vitest";
import { CATEGORIES } from "./categories";
import { DAILY_POOL } from "./daily-pool";
import { LIVE_GAMES } from "@/games/registry";
import { gamesForPuzzle, setForPuzzle } from "./schedule";
import { dateKeyForPuzzle, nextThemeDay, puzzlesOfWeek, themeFor, THEME_ORDER, weekdayOf, weekOf } from "./theme";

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
      const { slots, theme } = setForPuzzle(p);
      if (theme) continue;
      const ids = slots.map((s) => s.gameId!);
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
    expect(themeFor(6)).toBe(THEME_ORDER[0]);
    expect(themeFor(13)).toBe(THEME_ORDER[1]);
    expect(themeFor(5)).toBeNull();
    expect(nextThemeDay(2)).toEqual({ puzzle: 6, category: THEME_ORDER[0] });
    expect(new Set(THEME_ORDER).size).toBe(CATEGORIES.length);
  });
  it("fills all three slots with different games of the theme", () => {
    for (let k = 0; k < 26; k++) {
      const p = 6 + 7 * k;
      const { slots, theme } = setForPuzzle(p);
      const ids = gamesForPuzzle(p);
      expect(ids).toHaveLength(3);
      expect(new Set(ids).size).toBe(3);
      for (const id of ids) expect(LIVE_GAMES.find((g) => g.id === id)!.category).toBe(theme);
      expect(slots.every((s) => s.seed === `daily:${p}:${s.gameId}`)).toBe(true);
    }
  });
});
