import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminToken, isAdminToken } from "@/server/admin";
import { savePick } from "@/server/daily-picks";
import { type Db, getDb } from "@/server/db/client";

/** Admin form: pick (or with action=reset, un-pick) the three daily games for one date. */
export async function POST(req: Request) {
  if (!adminToken()) return new Response("Not found", { status: 404 });
  if (!isAdminToken((await cookies()).get(ADMIN_COOKIE)?.value)) return new Response("Forbidden", { status: 403 });
  const db = getDb();
  if (!db) return new Response("No database", { status: 503 });
  const form = await req.formData();
  if (form.get("action") === "fill") return fill(db, form, req.url);
  const dateKey = String(form.get("date") ?? "");
  const games = form.get("action") === "reset" ? null : [0, 1, 2].map((i) => String(form.get(`slot${i}`) ?? ""));
  const r = await savePick(db, dateKey, games);
  const to = new URL("/admin", req.url);
  to.searchParams.set("daily", "error" in r ? r.error : "saved");
  to.hash = "daily";
  return Response.redirect(to, 303);
}

/** "Fill the coming week": saves every suggested day the form sent (fill-YYYY-MM-DD = "a,b,c"). */
async function fill(db: Db, form: FormData, url: string) {
  let saved = 0;
  let error: string | null = null;
  for (const [key, value] of form.entries()) {
    if (!key.startsWith("fill-") || typeof value !== "string") continue;
    const r = await savePick(db, key.slice(5), value.split(","));
    if ("error" in r) error ??= r.error;
    else saved++;
  }
  const to = new URL("/admin", url);
  to.searchParams.set("daily", error ?? (saved ? "filled" : "nothing-to-fill"));
  to.hash = "daily";
  return Response.redirect(to, 303);
}
