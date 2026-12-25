"use client";

import { useSyncExternalStore } from "react";
import { isIos, thisDevice } from "./install";
import { createLocalStore } from "./local-store";
import { DEFAULT_HOUR, isReminderHour } from "./reminder-time";
import { SERVER_SYNC, warmUp } from "./server-sync";

/**
 * The daily reminder in this browser (Web Push). Off until the player turns it on; each browser has
 * its own. The server keeps the address and sends the message (server/reminders.ts).
 *
 * "unavailable"   no server, or a browser without notifications
 * "needs-install" iPhone and iPad allow them only from the home screen icon
 * "blocked"       the player said no in the browser; only its settings can undo that
 */
export type ReminderState = "unavailable" | "needs-install" | "blocked" | "off" | "on";

interface Saved {
  on: boolean;
  hour: number;
  endpoint: string | null;
  /** When the server last heard from this browser (ISO). */
  syncedAt: string | null;
}

const store = createLocalStore<Saved>("daygem:reminder", () => ({ on: false, hour: DEFAULT_HOUR, endpoint: null, syncedAt: null }), (raw) => {
  const r = (raw ?? {}) as Partial<Saved>;
  return { on: r.on === true, hour: isReminderHour(r.hour) ? r.hour : DEFAULT_HOUR, endpoint: r.endpoint ?? null, syncedAt: r.syncedAt ?? null };
});

const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function currentState(): ReminderState {
  if (!SERVER_SYNC) return "unavailable";
  if (!supported()) {
    const d = thisDevice();
    return isIos(d) && !d.standalone ? "needs-install" : "unavailable";
  }
  if (Notification.permission === "denied") return "blocked";
  return store.get().on && Notification.permission === "granted" ? "on" : "off";
}

export function useReminder(): { state: ReminderState; hour: number } | null {
  const state = useSyncExternalStore(store.subscribe, currentState, () => null);
  const { hour } = useSyncExternalStore(store.subscribe, store.get, store.getServerSnapshot);
  return state && { state, hour };
}

const send = (method: "POST" | "DELETE", body: unknown) =>
  fetch("/api/reminders", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });

const bytes = (base64url: string) => Uint8Array.from(atob(base64url.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const sameKey = (a: ArrayBuffer | null, b: Uint8Array) => !!a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);

/** Subscribes this browser (or reuses its subscription) and tells the server. Throws when anything fails. */
async function register(hour: number) {
  if (!(await warmUp())) throw new Error("no session");
  const r = await fetch("/api/reminders");
  if (!r.ok) throw new Error("no key");
  const key = bytes(((await r.json()) as { key: string }).key);
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  let sub = await pushManager.getSubscription();
  if (sub && !sameKey(sub.options.applicationServerKey, key)) {
    await sub.unsubscribe(); // made for another key: the server could no longer reach it
    sub = null;
  }
  sub ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const { keys } = sub.toJSON();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const saved = await send("POST", { endpoint: sub.endpoint, p256dh: keys?.p256dh, auth: keys?.auth, timeZone, hour });
  if (!saved.ok) throw new Error(`save failed: ${saved.status}`);
  store.set({ on: true, hour, endpoint: sub.endpoint, syncedAt: new Date().toISOString() });
}

/**
 * Turns the reminder on, or moves it to another time. Call straight from a tap: browsers only show
 * the permission question then. Resolves to an error text, or null when it worked or the player said no.
 */
export async function setReminder(hour: number): Promise<string | null> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    store.update((s) => ({ ...s, on: false }));
    return null;
  }
  try {
    await register(hour);
    return null;
  } catch (e) {
    console.warn("reminder", e);
    return "That didn't work. Check your connection and try again.";
  }
}

export async function turnOffReminder(): Promise<void> {
  const { endpoint } = store.get();
  store.update((s) => ({ ...s, on: false, endpoint: null }));
  if (endpoint) await send("DELETE", { endpoint }).catch(() => null);
  const reg = supported() ? await navigator.serviceWorker.getRegistration("/") : undefined;
  await (await reg?.pushManager.getSubscription())?.unsubscribe().catch(() => false);
}

const WEEK = 7 * 86_400_000;

/** Once a week, and when the browser dropped or changed it, renews the subscription (also after moving time zone). */
export async function refreshReminder(): Promise<void> {
  if (!SERVER_SYNC || !store.get().on || !supported()) return;
  const s = store.get();
  if (Notification.permission !== "granted") return turnOffReminder();
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  const fresh = s.syncedAt && Date.now() - new Date(s.syncedAt).getTime() < WEEK;
  if (sub?.endpoint === s.endpoint && fresh) return;
  await register(s.hour).catch((e) => console.warn("reminder", e));
}
