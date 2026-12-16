import { SITE } from "./config";
import { hashString } from "./rng";

/**
 * Daily schedule. A "date key" is a local calendar date (YYYY-MM-DD).
 * Puzzle numbers count days since launch, starting at 1.
 */

const DAY_MS = 86_400_000;

export function dateKeyOf(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function utcDayNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) throw new Error(`Bad date key ${dateKey}`);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

export function puzzleNumberFor(dateKey: string): number {
  return utcDayNumber(dateKey) - utcDayNumber(SITE.launchDate) + 1;
}

/** Seed for one game on one puzzle. Same for every player. */
export function dailySeed(puzzle: number, gameId: string): string {
  return `daily:${puzzle}:${gameId}`;
}

export interface DailySlot {
  index: number;
  /** null while the slot's game is still in development. */
  gameId: string | null;
  seed: string | null;
}

/**
 * Picks the games for a puzzle from the daily-eligible games.
 *   first slots  one per featured category, rotating among that category's games
 *   the rest     rotate through the other games
 * A category never appears twice in one day.
 */
export function dailySetFor(
  puzzle: number,
  games: readonly { id: string; category: string }[],
  size: number = SITE.dailySetSize,
  featured: readonly string[] = SITE.dailyFeatured,
): DailySlot[] {
  type G = (typeof games)[number];
  const slots: DailySlot[] = [];
  const used = new Set<string>();
  const push = (g: G | undefined) => {
    if (g) used.add(g.category);
    slots.push({ index: slots.length, gameId: g?.id ?? null, seed: g ? dailySeed(puzzle, g.id) : null });
  };
  const rotate = (pool: readonly G[], salt: string, step: number): G | undefined => {
    if (!pool.length) return undefined;
    const offset = hashString(`rot:${salt}:${puzzle}`) % pool.length;
    for (let k = 0; k < pool.length; k++) {
      const candidate = pool[(offset + step + k) % pool.length];
      if (candidate && !used.has(candidate.category)) return candidate;
    }
    return undefined;
  };

  for (const cat of featured) {
    if (slots.length >= size) break;
    push(rotate(games.filter((g) => g.category === cat), cat, 0));
  }
  const others = games.filter((g) => !featured.includes(g.category));
  for (let i = 0; slots.length < size; i++) push(rotate(others, "free", i));
  return slots;
}

/**
 * Theme-day set: every slot from one category, rotating through that category's games so a
 * theme comes back with a different mix.
 */
export function themeSetFor(
  puzzle: number,
  category: string,
  games: readonly { id: string; category: string }[],
  size: number = SITE.dailySetSize,
): DailySlot[] {
  const pool = games.filter((g) => g.category === category);
  const offset = pool.length ? hashString(`theme:${category}:${puzzle}`) % pool.length : 0;
  return Array.from({ length: size }, (_, index) => {
    const g = index < pool.length ? pool[(offset + index) % pool.length] : undefined;
    return { index, gameId: g?.id ?? null, seed: g ? dailySeed(puzzle, g.id) : null };
  });
}

/** Milliseconds until local midnight. */
export function msUntilTomorrow(now: Date): number {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next.getTime() - now.getTime();
}
