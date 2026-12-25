import { createECDH, hkdfSync } from "node:crypto";
import { sendNotification } from "web-push";
import { baseUrl } from "./auth";

/**
 * Web Push: how browsers get the daily reminder. Push services want every message signed with the
 * site's own key pair. Ours is derived from BETTER_AUTH_SECRET, so there is no extra key to set up
 * or keep. If that secret ever changes the pair does too, and browsers subscribe again by themselves
 * on the next visit (platform/reminders.ts compares the key).
 */
export interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

export function vapidKeys(secret = process.env.BETTER_AUTH_SECRET): VapidKeys | null {
  if (!secret) return null;
  for (let i = 0; ; i++) {
    const priv = Buffer.from(hkdfSync("sha256", secret, "daygem", `web-push vapid ${i}`, 32));
    const ecdh = createECDH("prime256v1");
    try {
      ecdh.setPrivateKey(priv);
    } catch {
      continue; // outside the curve's range (about 1 in 4 billion): take the next one
    }
    return { publicKey: ecdh.getPublicKey().toString("base64url"), privateKey: priv.toString("base64url") };
  }
}

/** The browser makers' push services. The server only ever posts to these, whatever a client sends. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /^jmt17\.google\.com$/, /\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];

export function isPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 2000) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && !u.username && PUSH_HOSTS.some((h) => h.test(u.hostname));
  } catch {
    return false;
  }
}

export interface PushMessage {
  title: string;
  body: string;
  url: string;
}
export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth: string;
}
/** "gone": the player removed the permission or the browser; forget the address. */
export type PushOutcome = "sent" | "gone" | "failed";

export async function sendPush(to: PushTarget, message: PushMessage): Promise<PushOutcome> {
  const keys = vapidKeys();
  if (!keys) return "failed";
  try {
    await sendNotification({ endpoint: to.endpoint, keys: { p256dh: to.p256dh, auth: to.auth } }, JSON.stringify(message), {
      vapidDetails: { subject: baseUrl() ?? "https://daygem.vercel.app", ...keys },
      // A phone that is off gets it when it wakes, but not after the day is nearly over.
      TTL: 6 * 3600,
      timeout: 10_000,
    });
    return "sent";
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    console.error("push failed", new URL(to.endpoint).hostname, status ?? (e as Error).message);
    return "failed";
  }
}
