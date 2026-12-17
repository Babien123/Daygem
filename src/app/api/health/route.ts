import { sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { json } from "@/server/http";

export const dynamic = "force-dynamic";

/** Is the server side on, and can it reach the database? */
export async function GET() {
  const db = getDb();
  if (!db) return json({ server: false });
  try {
    await db.execute(sql`select 1`);
    return json({ server: true, db: true });
  } catch {
    return json({ server: true, db: false }, 503);
  }
}
