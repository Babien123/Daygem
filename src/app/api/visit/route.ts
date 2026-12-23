import { ADMIN_COOKIE, isAdminToken } from "@/server/admin";
import { getDb } from "@/server/db/client";
import { bad, noServer, readJson } from "@/server/http";
import { isBot, recordVisit } from "@/server/visits";

const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

function cookie(req: Request, name: string): string | null {
  const hit = (req.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${name}=`));
  try {
    return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
  } catch {
    return null;
  }
}

/** Counts one page view, game start or game finish. Body: { kind, path, from?, campaign? }. */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return bad("cross-site", 403);
  const ua = req.headers.get("user-agent") ?? "";
  // Robots aren't visitors, and neither is whoever runs the site (signed in on /admin on this device).
  if (isBot(ua) || isAdminToken(cookie(req, ADMIN_COOKIE))) return done();
  let body: Record<string, unknown>;
  try {
    body = (await readJson(req, 1_000)) as Record<string, unknown>;
  } catch {
    return bad("bad-json");
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "";
  const r = await recordVisit(db, { ip, ua }, body ?? {});
  return "error" in r ? bad(r.error, r.status) : done();
}
