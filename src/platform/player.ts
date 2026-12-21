import { createLocalStore } from "./local-store";
import { cleanName, isBlockedName } from "./names";
import type { GameResult } from "./types";

/**
 * The local player: a display name, friends added by code, and private leagues.
 * Until accounts exist, friends swap "friend codes": a short text that carries a player's name and
 * their recent Daily scores. Paste a friend's code to see them in your leagues; paste a newer code
 * to update them. On the live site the display name is also sent to the server, because it is shown
 * on the public leaderboards; friends and leagues stay on this device.
 */

export interface FriendCard {
  id: string;
  name: string;
  /** When the code was made (ISO). */
  at: string;
  /** puzzle -> gameId -> score (Daily attempts only). */
  days: Record<number, Record<string, number>>;
}

export interface PrivateLeague {
  id: string;
  name: string;
  createdAt: string;
  /** Friend ids in this league (you are always in it). */
  members: string[];
}

export interface Player {
  id: string;
  name: string;
  friends: FriendCard[];
  leagues: PrivateLeague[];
  /** Achievement ids already announced, so each unlock is celebrated once. */
  seen: string[];
}

const randomId = () => {
  const a = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(a);
  else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
};

const fresh = (): Player => ({ id: randomId(), name: "", friends: [], leagues: [], seen: [] });

export const playerStore = createLocalStore<Player>("ff:v1:player", fresh, (raw) => {
  const p = (raw ?? {}) as Partial<Player>;
  return { ...fresh(), ...p, friends: p.friends ?? [], leagues: p.leagues ?? [], seen: p.seen ?? [] } as Player;
});

export const displayName = (p: Player) => p.name.trim() || "You";
export { cleanName, MAX_NAME } from "./names";

// ---------- friend codes ----------

const PREFIX = "FF1-";
const CODE_DAYS = 14;

export function toBase64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Your code: name plus the last two weeks of Daily scores. */
export function makeFriendCode(player: Player, results: readonly GameResult[], today: number, now = new Date()): string {
  const days: FriendCard["days"] = {};
  for (const r of results) {
    if (r.mode !== "daily" || r.puzzle === undefined || r.puzzle <= today - CODE_DAYS) continue;
    (days[r.puzzle] ??= {})[r.gameId] = r.score;
  }
  const body = JSON.stringify({ v: 1, i: player.id, n: displayName(player) === "You" ? "Friend" : displayName(player), t: now.toISOString(), d: days });
  return PREFIX + toBase64Url(body);
}

export type ParseResult = { ok: true; card: FriendCard } | { ok: false; error: string };

export function parseFriendCode(input: string): ParseResult {
  const m = input.match(/FF1-[A-Za-z0-9_-]+/);
  if (!m) return { ok: false, error: "That doesn't look like a friend code. It starts with FF1-." };
  try {
    const o = JSON.parse(fromBase64Url(m[0].slice(PREFIX.length))) as { v: number; i: string; n: string; t: string; d: Record<string, Record<string, number>> };
    if (o.v !== 1 || typeof o.i !== "string" || typeof o.n !== "string" || typeof o.d !== "object") throw new Error("shape");
    const days: FriendCard["days"] = {};
    for (const [p, games] of Object.entries(o.d)) {
      const n = Number(p);
      if (!Number.isInteger(n) || n < 1) continue;
      days[n] = {};
      for (const [g, sc] of Object.entries(games)) if (typeof sc === "number" && Number.isFinite(sc) && sc >= 0) days[n]![g.slice(0, 24)] = Math.round(sc);
    }
    return { ok: true, card: { id: o.i.slice(0, 24), name: cleanName(o.n) || "Friend", at: String(o.t), days } };
  } catch {
    return { ok: false, error: "This code is damaged or incomplete. Ask your friend to copy it again." };
  }
}

/** Adds or refreshes a friend. Returns what happened, for the message shown. */
export function addFriend(card: FriendCard): "added" | "updated" | "self" | "older" {
  const p = playerStore.get();
  if (card.id === p.id) return "self";
  const existing = p.friends.find((f) => f.id === card.id);
  if (existing && existing.at > card.at) return "older";
  // Merge days, so an older code's days aren't lost when a newer one only covers two weeks.
  const merged: FriendCard = existing ? { ...card, days: { ...existing.days, ...card.days } } : card;
  playerStore.set({ ...p, friends: [...p.friends.filter((f) => f.id !== card.id), merged] });
  return existing ? "updated" : "added";
}

export function removeFriend(id: string) {
  const p = playerStore.get();
  playerStore.set({ ...p, friends: p.friends.filter((f) => f.id !== id), leagues: p.leagues.map((l) => ({ ...l, members: l.members.filter((m) => m !== id) })) });
}

/** Saves the display name. Returns false (and keeps the old one) for a blocked hate word. */
export function setName(name: string): boolean {
  const clean = cleanName(name);
  if (clean && isBlockedName(clean)) return false;
  playerStore.update((p) => ({ ...p, name: clean }));
  return true;
}

export const NAME_NOT_ALLOWED = "That name isn't allowed. Pick another one.";

export function createLeague(name: string, members: string[]): PrivateLeague {
  const league: PrivateLeague = { id: randomId(), name: cleanName(name) || "My league", createdAt: new Date().toISOString(), members };
  playerStore.update((p) => ({ ...p, leagues: [...p.leagues, league] }));
  return league;
}
export function updateLeague(id: string, patch: Partial<Pick<PrivateLeague, "name" | "members">>) {
  playerStore.update((p) => ({ ...p, leagues: p.leagues.map((l) => (l.id === id ? { ...l, ...patch, name: patch.name !== undefined ? cleanName(patch.name) || l.name : l.name } : l)) }));
}
export function deleteLeague(id: string) {
  playerStore.update((p) => ({ ...p, leagues: p.leagues.filter((l) => l.id !== id) }));
}
export function markSeen(ids: string[]) {
  if (!ids.length) return;
  playerStore.update((p) => ({ ...p, seen: [...new Set([...p.seen, ...ids])] }));
}
