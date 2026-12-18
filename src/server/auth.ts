import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { getDb, type Db } from "./db/client";
import * as schema from "./db/schema";

/**
 * Accounts (stage 1): every player gets a guest account the first time they play. Saving it with
 * an email link or Google comes in stage 3; when a guest signs in, onLinkAccount moves their
 * attempts and profile to the real account.
 */
function makeAuth(db: Db) {
  return betterAuth({
    appName: "Daygem",
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined),
    trustedOrigins: trustedOrigins(),
    database: drizzleAdapter(db, { provider: "pg", schema }),
    session: { expiresIn: 60 * 60 * 24 * 365, updateAge: 60 * 60 * 24 },
    // The default allows 3 sign-ins per 10 s per IP. A whole class or office behind one address can
    // open the site at once, so new guest accounts get a roomier limit.
    rateLimit: { customRules: { "/sign-in/anonymous": { window: 60, max: 60 } } },
    plugins: [
      anonymous({
        emailDomainName: "guest.daygem.app",
        onLinkAccount: async ({ anonymousUser, newUser }) => {
          await db.update(schema.attempt).set({ userId: newUser.user.id }).where(eq(schema.attempt.userId, anonymousUser.user.id));
        },
      }),
      nextCookies(),
    ],
  });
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
