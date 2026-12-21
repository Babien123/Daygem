import { cookies } from "next/headers";
import { reviewAttempt } from "@/server/attempts";
import { ADMIN_COOKIE, adminToken, isAdminToken } from "@/server/admin";
import { getDb } from "@/server/db/client";
import { joinLeagueAfter } from "@/server/leagues";

/** Admin form: approve (count it) or reject a result held for review, or take a counted one off the boards. */
export async function POST(req: Request) {
  if (!adminToken()) return new Response("Not found", { status: 404 });
  if (!isAdminToken((await cookies()).get(ADMIN_COOKIE)?.value)) return new Response("Forbidden", { status: 403 });
  const db = getDb();
  if (!db) return new Response("No database", { status: 503 });
  const form = await req.formData();
  const id = String(form.get("id") ?? "");
  const action = form.get("action") === "approve" ? "approve" : "reject";
  const row = id ? await reviewAttempt(db, id, action) : null;
  if (row && action === "approve") await joinLeagueAfter(db, row).catch(() => null);
  return Response.redirect(new URL("/admin#review", req.url), 303);
}
