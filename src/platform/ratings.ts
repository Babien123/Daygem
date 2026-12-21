import { createLocalStore } from "./local-store";

/**
 * Star ratings (1 to 5) that the player gives a game on its results screen. One rating per game,
 * the latest wins. Kept on this device, and sent to the server (when there is one) so the admin page
 * can show what players think of each game.
 */
export type Stars = 1 | 2 | 3 | 4 | 5;
export interface Rating {
  stars: Stars;
  /** ISO time of the latest change. */
  at: string;
  /** How many runs of the game the player had finished when they rated it. */
  plays: number;
}
export type Ratings = Record<string, Rating>;

export const isStars = (v: unknown): v is Stars => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5;

function clean(raw: unknown): Ratings {
  const out: Ratings = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [id, r] of Object.entries(raw as Record<string, unknown>)) {
    const v = r as Partial<Rating> | null;
    if (v && isStars(v.stars)) out[id] = { stars: v.stars, at: typeof v.at === "string" ? v.at : new Date(0).toISOString(), plays: typeof v.plays === "number" ? v.plays : 0 };
  }
  return out;
}

export const ratingsStore = createLocalStore<Ratings>("daygem:ratings", () => ({}), clean);

/** Pure: the store with one game's rating set. */
export function withRating(store: Ratings, gameId: string, stars: Stars, plays: number, now = new Date()): Ratings {
  return { ...store, [gameId]: { stars, at: now.toISOString(), plays } };
}

/**
 * How the results screen offers rating: the full question the first time, and again once the player
 * has played the game a lot more since (opinions change), otherwise just their stars, small, to change.
 */
export const ASK_AGAIN_AFTER = 15;
export function ratingPrompt(existing: Rating | undefined, plays: number): "ask" | "ask-again" | "rated" {
  if (!existing) return "ask";
  return plays - existing.plays >= ASK_AGAIN_AFTER ? "ask-again" : "rated";
}

export const STAR_WORDS: Record<Stars, string> = { 1: "Not for me", 2: "Meh", 3: "It's okay", 4: "Good", 5: "Love it" };
