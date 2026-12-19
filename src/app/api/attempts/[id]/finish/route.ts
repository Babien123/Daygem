import { finishAttempt } from "@/server/attempts";
import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";
import { ensureMember } from "@/server/leagues";

/** Finish a started attempt. Body: { score, durationMs, rounds, timeline? }. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  const { id } = await ctx.params;
  let body: Record<string, unknown>;
  try {
    body = (await readJson(req, 64_000)) as Record<string, unknown>;
  } catch {
    return bad("bad-json");
  }
  const r = await finishAttempt(db, userId, id, body ?? {});
  if ("error" in r) return bad(r.error, r.status);
  if (r.attempt.status === "counted" && r.attempt.puzzle !== null) {
    // A counted daily places the player in this week's league group. Never fail the finish over it.
    await ensureMember(db, userId, r.attempt.puzzle).catch((e) => console.error("league join failed", e));
  }
  return json({ id: r.attempt.id, status: r.attempt.status });
}
