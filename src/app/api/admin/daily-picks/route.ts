import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminToken, isAdminToken } from "@/server/admin";
import { savePick } from "@/server/daily-picks";
import { getDb } from "@/server/db/client";

/** Admin form: pick (or with action=reset, un-pick) the three daily games for one date. */
export async function POST(req: Request) {
  if (!adminToken()) return new Response("Not found", { status: 404 });
  if (!isAdminToken((await cookies()).get(ADMIN_COOKIE)?.value)) return new Response("Forbidden", { status: 403 });
  const db = getDb();
  if (!db) return new Response("No database", { status: 503 });
  const form = await req.formData();
  const dateKey = String(form.get("date") ?? "");
  const games = form.get("action") === "reset" ? null : [0, 1, 2].map((i) => String(form.get(`slot${i}`) ?? ""));
  const r = await savePick(db, dateKey, games);
  const to = new URL("/admin", req.url);
  to.searchParams.set("daily", "error" in r ? r.error : "saved");
  to.hash = "daily";
  return Response.redirect(to, 303);
}
