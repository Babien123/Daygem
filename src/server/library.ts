import { eq, sql } from "drizzle-orm";
import { gameById } from "@/games/registry";
import type { Db } from "./db/client";
import { profile } from "./db/schema";
import { ensureProfile } from "./attempts";

/**
 * A player's own library lists, kept on their account so they follow them to every device they sign
 * in on: Favorites (hearted games) and Continue playing (games they played last, from their plays).
 */

/** Most favourites kept. Far more than anyone hearts; stops a runaway client from storing junk. */
export const MAX_FAVORITES = 200;
/** How many games Continue playing gets from the server. */
export const RECENT_LIMIT = 12;

export interface Library {
  favorites: string[];
  /** When the list last changed (ISO), or null when it never has. */
  favoritesAt: string | null;
  /** Games played lately on any device, latest first. */
  recent: { gameId: string; at: string }[];
}

export async function getLibrary(db: Db, userId: string): Promise<Library> {
  const [p] = await db.select({ favorites: profile.favorites, favoritesAt: profile.favoritesAt }).from(profile).where(eq(profile.userId, userId));
  const r = await db.execute(sql`
    select game_id as "gameId", max(finished_at) as at
    from attempt
    where user_id = ${userId} and finished_at is not null
    group by game_id
    order by at desc
    limit ${RECENT_LIMIT}`);
  return {
    favorites: cleanFavorites(p?.favorites),
    favoritesAt: p?.favoritesAt ? p.favoritesAt.toISOString() : null,
    recent: (r.rows as unknown as { gameId: string; at: Date | string }[]).map((x) => ({ gameId: x.gameId, at: new Date(x.at).toISOString() })),
  };
}

/** Known game ids only, each once, capped. */
export function cleanFavorites(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const id of list) if (typeof id === "string" && gameById(id) && !out.includes(id)) out.push(id);
  return out.slice(0, MAX_FAVORITES);
}

/**
 * Saves the favourites a device sends, unless the account already holds a newer list (another
 * device changed it since): then the stored one wins and is sent back for the device to take.
 */
export async function saveFavorites(db: Db, userId: string, body: { favorites?: unknown; at?: unknown }, now = new Date()): Promise<{ favorites: string[]; favoritesAt: string } | { error: string; status: number }> {
  if (!Array.isArray(body.favorites)) return { error: "bad-favorites", status: 400 };
  const at = typeof body.at === "string" ? new Date(body.at) : now;
  if (Number.isNaN(at.getTime())) return { error: "bad-time", status: 400 };
  // A device clock ahead of ours must not lock the list: never store a time in the future.
  const when = at > now ? now : at;
  const favorites = cleanFavorites(body.favorites);
  await ensureProfile(db, userId);
  const [p] = await db.select({ favorites: profile.favorites, favoritesAt: profile.favoritesAt }).from(profile).where(eq(profile.userId, userId));
  if (p?.favoritesAt && p.favoritesAt > when) return { favorites: cleanFavorites(p.favorites), favoritesAt: p.favoritesAt.toISOString() };
  await db.update(profile).set({ favorites, favoritesAt: when }).where(eq(profile.userId, userId));
  return { favorites, favoritesAt: when.toISOString() };
}

/** Signing in on a second device: the account keeps its favourites and gains the guest's, newest first. */
export function mergeFavorites(account: unknown, guest: unknown): string[] {
  return cleanFavorites([...cleanFavorites(account), ...cleanFavorites(guest)]);
}
