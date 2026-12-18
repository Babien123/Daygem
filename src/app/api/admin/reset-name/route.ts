import { cookies } from "next/headers";
import { resetName } from "@/server/accounts";
import { ADMIN_COOKIE, adminToken, isAdminToken } from "@/server/admin";
import { getDb } from "@/server/db/client";

/** Admin form: put one player's name back to "Player XXXX". */
export async function POST(req: Request) {
  if (!adminToken()) return new Response("Not found", { status: 404 });
  if (!isAdminToken((await cookies()).get(ADMIN_COOKIE)?.value)) return new Response("Forbidden", { status: 403 });
  const db = getDb();
  if (!db) return new Response("No database", { status: 503 });
  const userId = String((await req.formData()).get("userId") ?? "");
  if (userId) await resetName(db, userId);
  return Response.redirect(new URL("/admin#names", req.url), 303);
}
