import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { databaseUrl } from "../../../scripts/database-url.mjs";
import * as schema from "./schema";

/**
 * The database, or null when DATABASE_URL isn't set (local dev without Postgres, the claude.ai
 * preview, tests that don't need it). Every server route checks for null and answers 503, so the
 * site keeps working in local-only mode.
 */
export type Db = NodePgDatabase<typeof schema>;

const g = globalThis as unknown as { __daygemDb?: Db | null };

export function getDb(): Db | null {
  if (g.__daygemDb !== undefined) return g.__daygemDb;
  const url = databaseUrl();
  if (!url) return (g.__daygemDb = null);
  const pool = new Pool({ connectionString: strictSsl(url), max: 5, idleTimeoutMillis: 10_000 });
  return (g.__daygemDb = drizzle(pool, { schema }));
}

/** Tests point the app at another database. */
export function setDbForTests(db: Db | null) {
  g.__daygemDb = db;
}

/**
 * Hosts like Neon hand out URLs with sslmode=require. pg already treats that as verify-full (full
 * certificate check) but logs a warning on every cold start; saying verify-full outright keeps the
 * same security and silences it.
 */
export function strictSsl(url: string): string {
  return url.replace(/([?&]sslmode=)(prefer|require|verify-ca)\b/, "$1verify-full");
}
