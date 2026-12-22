import { startDaily, startRun } from "@/server/attempts";
import { getDb } from "@/server/db/client";
import { bad, currentUserId, json, noServer, readJson } from "@/server/http";

/**
 * Start a run. Body: { gameId, puzzle, tzOffset } starts (or resumes) today's shared daily puzzle;
 * { mode: "practice", gameId, tzOffset, difficulty?, theme? } starts any other run.
 */
export async function POST(req: Request) {
  const db = getDb();
  if (!db) return noServer();
  const userId = await currentUserId(req);
  if (!userId) return bad("no-session", 401);
  let body: Record<string, unknown>;
  try {
    body = (await readJson(req, 2_000)) as Record<string, unknown>;
  } catch {
    return bad("bad-json");
  }
  if (body?.mode === "practice") {
    const p = await startRun(db, userId, body);
    return "error" in p ? bad(p.error, p.status) : json({ id: p.attempt.id, status: p.attempt.status }, 201);
  }
  const r = await startDaily(db, userId, body ?? {});
  if ("error" in r) return bad(r.error, r.status);
  const a = r.attempt;
  return json({ id: a.id, status: a.status, seed: a.seed, created: r.created, score: a.score }, r.created ? 201 : 200);
}
