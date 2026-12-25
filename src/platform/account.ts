import { dailySeed } from "./daily";
import { playerStore } from "./player";
import { dailyResult, resultsStore } from "./results-store";
import { turnOffReminder } from "./reminders";
import { SERVER_SYNC, warmUp } from "./server-sync";
import type { GameResult } from "./types";

/**
 * Saving progress with an email link or Google (stage 3). Playing never needs an account: guests
 * keep everything on the server too. Saving lets you sign in on another device and keep it all.
 */

export interface Me {
  session: boolean;
  saved: boolean;
  email: string | null;
  name: string;
  ageOk: boolean;
  providers: { email: boolean; google: boolean };
}

const RETURN = "/profile?saved=1";
const ERROR = "/profile?saveError=1";
const post = (url: string, body: unknown) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });

export async function getMe(): Promise<Me | null> {
  if (!SERVER_SYNC) return null;
  try {
    await warmUp();
    const r = await fetch("/api/me", { credentials: "same-origin" });
    return r.ok ? ((await r.json()) as Me) : null;
  } catch {
    return null;
  }
}

export async function confirmOver13(): Promise<boolean> {
  const r = await post("/api/me/age", { over13: true }).catch(() => null);
  return Boolean(r?.ok);
}

/** Sends the sign-in link. Resolves to an error message, or null when the email is on its way. */
export async function sendEmailLink(email: string): Promise<string | null> {
  const r = await post("/api/auth/sign-in/magic-link", { email, callbackURL: RETURN, newUserCallbackURL: RETURN, errorCallbackURL: ERROR }).catch(() => null);
  if (!r) return "Couldn't reach the server. Check your connection and try again.";
  if (r.status === 429) return "Too many tries. Wait a minute and try again.";
  if (!r.ok) return "That email couldn't be sent. Check the address and try again.";
  return null;
}

/** Goes to Google's sign-in page and back to the profile. */
export async function signInWithGoogle(): Promise<string | null> {
  const r = await post("/api/auth/sign-in/social", { provider: "google", callbackURL: RETURN, newUserCallbackURL: RETURN, errorCallbackURL: ERROR }).catch(() => null);
  if (!r?.ok) return "Google sign-in isn't available right now.";
  const { url } = (await r.json()) as { url?: string };
  if (!url) return "Google sign-in isn't available right now.";
  window.location.assign(url);
  return null;
}

export async function signOut(): Promise<void> {
  await post("/api/auth/sign-out", {}).catch(() => null);
  forgetSession();
}

/** Deletes the account and everything on the server, then this device's copy. */
export async function deleteEverything(): Promise<boolean> {
  await turnOffReminder();
  const r = await post("/api/me/delete", { confirm: "delete" }).catch(() => null);
  if (!r?.ok) return false;
  resultsStore.clear();
  try {
    for (const k of Object.keys(window.localStorage)) if (k.startsWith("daygem:") || k.startsWith("ff:v1:")) window.localStorage.removeItem(k);
  } catch {
    /* ignore */
  }
  playerStore.set({ ...playerStore.get(), name: "", friends: [], leagues: [] });
  forgetSession();
  return true;
}

function forgetSession() {
  try {
    window.localStorage.removeItem("daygem:syncedName");
    // A new guest after signing out must not upload this device's history again.
    window.localStorage.setItem("daygem:imported", new Date().toISOString());
  } catch {
    /* ignore */
  }
}

/** After signing in on a device, copies the account's daily history here (missing days, and better scores). */
export async function pullHistory(): Promise<number> {
  try {
    const r = await fetch("/api/me/history", { credentials: "same-origin" });
    if (!r.ok) return 0;
    const { results } = (await r.json()) as { results: { gameId: string; puzzle: number; score: number | null; durationMs: number | null; rounds: unknown; finishedAt: string | null }[] };
    let added = 0;
    for (const x of results) {
      if (x.score === null) continue;
      const res: GameResult = {
        gameId: x.gameId,
        mode: "daily",
        seed: dailySeed(x.puzzle, x.gameId),
        puzzle: x.puzzle,
        score: x.score,
        rounds: Array.isArray(x.rounds) ? (x.rounds as GameResult["rounds"]) : [],
        durationMs: x.durationMs ?? 0,
        finishedAt: x.finishedAt ?? new Date().toISOString(),
      };
      const here = dailyResult(resultsStore.getSnapshot(), x.puzzle, x.gameId);
      if (here && here.score >= x.score) continue;
      resultsStore.save(res);
      added++;
    }
    return added;
  } catch {
    return 0;
  }
}
