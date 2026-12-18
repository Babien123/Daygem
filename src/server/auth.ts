import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous, magicLink } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { mergeGuestInto, providers } from "./accounts";
import { getDb, type Db } from "./db/client";
import * as schema from "./db/schema";
import { sendLoginEmail } from "./mail";

/**
 * Accounts: every player gets a guest account the first time they play. Saving it with an email
 * link (needs RESEND_API_KEY) or Google (needs GOOGLE_CLIENT_ID/SECRET) makes it a real account;
 * onLinkAccount then moves the guest's plays and profile over, also into an existing account.
 */
function makeAuth(db: Db) {
  const on = providers();
  return betterAuth({
    appName: "Daygem",
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: baseUrl(),
    trustedOrigins: trustedOrigins(),
    database: drizzleAdapter(db, { provider: "pg", schema }),
    session: { expiresIn: 60 * 60 * 24 * 365, updateAge: 60 * 60 * 24 },
    // The default allows 3 sign-ins per 10 s per IP. A whole class or office behind one address can
    // open the site at once, so new guest accounts get a roomier limit.
    rateLimit: { customRules: { "/sign-in/anonymous": { window: 60, max: 60 } } },
    socialProviders: on.google ? { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET!, prompt: "select_account" } } : {},
    account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
    plugins: [
      anonymous({
        emailDomainName: "guest.daygem.app",
        onLinkAccount: async ({ anonymousUser, newUser }) => {
          await mergeGuestInto(db, anonymousUser.user.id, newUser.user.id);
        },
      }),
      ...(on.email ? [magicLink({ expiresIn: 60 * 15, sendMagicLink: async ({ email, url }) => sendLoginEmail(email, url) })] : []),
      nextCookies(),
    ],
  });
}

/**
 * The address in sign-in links and Google's redirect. In production it must be the site's own
 * domain, not the per-deployment address: that one is behind Vercel's login and has other cookies.
 */
export function baseUrl(env: Record<string, string | undefined> = process.env): string | undefined {
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL;
  if (env.NEXT_PUBLIC_SITE_URL) return env.NEXT_PUBLIC_SITE_URL;
  if (env.VERCEL_ENV === "production" && env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (env.VERCEL_BRANCH_URL) return `https://${env.VERCEL_BRANCH_URL}`;
  return env.VERCEL_URL ? `https://${env.VERCEL_URL}` : undefined;
}

function trustedOrigins(): string[] {
  const out = new Set<string>();
  for (const v of [process.env.NEXT_PUBLIC_SITE_URL, process.env.BETTER_AUTH_URL]) if (v) out.add(v.replace(/\/$/, ""));
  for (const v of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) if (v) out.add(`https://${v}`);
  return [...out];
}

export type Auth = ReturnType<typeof makeAuth>;
const g = globalThis as unknown as { __daygemAuth?: { db: Db; auth: Auth } };

/** Better Auth bound to the current database, or null when there is none. */
export function getAuth(): Auth | null {
  const db = getDb();
  if (!db) return null;
  if (g.__daygemAuth?.db !== db) g.__daygemAuth = { db, auth: makeAuth(db) };
  return g.__daygemAuth.auth;
}
