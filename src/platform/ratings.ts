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
  /** For 1 or 2 stars: what was wrong (quick picks). */
  reasons?: Reason[];
}

/** The quick picks under "What was wrong?" (1 or 2 stars). Stored by id, shown by label. */
export const REASONS = [
  { id: "too-hard", label: "Too hard" },
  { id: "too-easy", label: "Too easy" },
  { id: "boring", label: "Boring" },
  { id: "confusing", label: "Confusing" },
  { id: "too-long", label: "Too long" },
  { id: "bug", label: "Something broke" },
] as const;
export type Reason = (typeof REASONS)[number]["id"];
const REASON_IDS = new Set<string>(REASONS.map((r) => r.id));
export const isReason = (v: unknown): v is Reason => typeof v === "string" && REASON_IDS.has(v);
/** Low ratings ask what was wrong. */
export const asksWhy = (stars: number) => stars <= 2;
export type Ratings = Record<string, Rating>;

export const isStars = (v: unknown): v is Stars => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5;

export function cleanRatings(raw: unknown): Ratings {
  const out: Ratings = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [id, r] of Object.entries(raw as Record<string, unknown>)) {
    const v = r as Partial<Rating> | null;
    if (!v || !isStars(v.stars)) continue;
    const reasons = Array.isArray(v.reasons) ? v.reasons.filter(isReason) : [];
    out[id] = { stars: v.stars, at: typeof v.at === "string" ? v.at : new Date(0).toISOString(), plays: typeof v.plays === "number" ? v.plays : 0, ...(reasons.length ? { reasons } : {}) };
  }
  return out;
}

export const ratingsStore = createLocalStore<Ratings>("daygem:ratings", () => ({}), cleanRatings);

/** Pure: the store with one game's rating set. Reasons stay while the rating stays low, and go once it's 3 or more. */
export function withRating(store: Ratings, gameId: string, stars: Stars, plays: number, now = new Date()): Ratings {
  const kept = asksWhy(stars) ? (store[gameId]?.reasons ?? []) : [];
  return { ...store, [gameId]: { stars, at: now.toISOString(), plays, ...(kept.length ? { reasons: kept } : {}) } };
}

/** Pure: turns one "What was wrong?" pick on or off (only for a low rating). */
export function withReasonToggled(store: Ratings, gameId: string, reason: Reason, now = new Date()): Ratings {
  const r = store[gameId];
  if (!r || !asksWhy(r.stars)) return store;
  const has = r.reasons?.includes(reason);
  const reasons = has ? r.reasons!.filter((x) => x !== reason) : REASONS.map((x) => x.id).filter((id) => id === reason || r.reasons?.includes(id));
  return { ...store, [gameId]: { ...r, at: now.toISOString(), reasons } };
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
