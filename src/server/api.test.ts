import { afterAll, beforeAll, describe, expect, it } from "vitest";

/*
 * End-to-end checks of the server routes against a real Postgres. Runs only when TEST_DATABASE_URL
 * is set (CI and most local runs skip it):
 *   TEST_DATABASE_URL=postgres://user:pw@localhost/daygem_test npm run db:migrate && npx vitest run src/server
 */
const URL_ = process.env.TEST_DATABASE_URL;

describe.skipIf(!URL_)("server API (real database)", () => {
  type Mod = {
    attempts: typeof import("@/app/api/attempts/route");
    finish: typeof import("@/app/api/attempts/[id]/finish/route");
    imp: typeof import("@/app/api/import/route");
    plays: typeof import("@/app/api/plays/route");
    auth: typeof import("@/app/api/auth/[...all]/route");
    schedule: typeof import("@/platform/schedule");
    daily: typeof import("@/platform/daily");
  };
  let m: Mod;
  let pool: import("pg").Pool;
  const base = "http://localhost:3000";

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_;
    process.env.BETTER_AUTH_URL = base;
    process.env.BETTER_AUTH_SECRET = "test-secret-test-secret-test-secret-123";
    const pg = await import("pg");
    pool = new pg.default.Pool({ connectionString: URL_ });
    await pool.query("truncate attempt, profile, session, account, verification, \"user\" cascade");
    m = {
      attempts: await import("@/app/api/attempts/route"),
      finish: await import("@/app/api/attempts/[id]/finish/route"),
      imp: await import("@/app/api/import/route"),
      plays: await import("@/app/api/plays/route"),
      auth: await import("@/app/api/auth/[...all]/route"),
      schedule: await import("@/platform/schedule"),
      daily: await import("@/platform/daily"),
    };
  });
  afterAll(async () => {
    await pool?.end();
  });

  async function guest(): Promise<string> {
    const r = await m.auth.POST(new Request(`${base}/api/auth/sign-in/anonymous`, { method: "POST", headers: { "content-type": "application/json", origin: base }, body: "{}" }));
    expect(r.status).toBe(200);
    const cookie = r.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("session_token");
    return cookie.split(";")[0]!;
  }
  const call = (h: (req: Request, ctx: never) => Promise<Response>, path: string, cookie: string | null, body: unknown, ctx?: unknown) =>
    h(new Request(`${base}${path}`, { method: "POST", headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }), ctx as never);

  const tz = -new Date().getTimezoneOffset();
  const todayPuzzle = () => m.daily.puzzleNumberFor(m.daily.dateKeyOf(new Date()));

  it("needs a session", async () => {
    const r = await call(m.attempts.POST, "/api/attempts", null, {});
    expect(r.status).toBe(401);
  });

  it("starts one attempt per daily game, resumes it, and counts a plausible finish", async () => {
    const cookie = await guest();
    const puzzle = todayPuzzle();
    const gameId = m.schedule.gamesForPuzzle(puzzle)[0]!;
    const a = await call(m.attempts.POST, "/api/attempts", cookie, { gameId, puzzle, tzOffset: tz });
    expect(a.status).toBe(201);
    const first = await a.json();
    expect(first.status).toBe("started");
    expect(first.seed).toBe(m.daily.dailySeed(puzzle, gameId));

    const again = await call(m.attempts.POST, "/api/attempts", cookie, { gameId, puzzle, tzOffset: tz });
    expect(again.status).toBe(200);
    expect((await again.json()).id).toBe(first.id);

    // Backdate the start so the claimed 30 s run fits the server's clock.
    await pool.query("update attempt set started_at = now() - interval '40 seconds' where id = $1", [first.id]);
    const f = await call(m.finish.POST, `/api/attempts/${first.id}/finish`, cookie, { score: 1234, durationMs: 30_000, rounds: [{ quality: 1, points: 1234 }] }, { params: Promise.resolve({ id: first.id }) });
    expect(f.status).toBe(200);
    expect((await f.json()).status).toBe("counted");

    const twice = await call(m.finish.POST, `/api/attempts/${first.id}/finish`, cookie, { score: 9999, durationMs: 30_000, rounds: [] }, { params: Promise.resolve({ id: first.id }) });
    expect(twice.status).toBe(409);
    const after = await call(m.attempts.POST, "/api/attempts", cookie, { gameId, puzzle, tzOffset: tz });
    expect((await after.json()).status).toBe("counted");
  });

  it("flags a run that finished faster than the server saw it", async () => {
    const cookie = await guest();
    const puzzle = todayPuzzle();
    const gameId = m.schedule.gamesForPuzzle(puzzle)[1]!;
    const a = await (await call(m.attempts.POST, "/api/attempts", cookie, { gameId, puzzle, tzOffset: tz })).json();
    const f = await call(m.finish.POST, `/api/attempts/${a.id}/finish`, cookie, { score: 500, durationMs: 60_000, rounds: [] }, { params: Promise.resolve({ id: a.id }) });
    expect((await f.json()).status).toBe("flagged");
  });

  it("refuses other days, other games and other players' attempts", async () => {
    const cookie = await guest();
    const puzzle = todayPuzzle();
    const [gameId] = m.schedule.gamesForPuzzle(puzzle);
    expect((await call(m.attempts.POST, "/api/attempts", cookie, { gameId, puzzle: puzzle + 3, tzOffset: tz })).status).toBe(409);
    expect((await call(m.attempts.POST, "/api/attempts", cookie, { gameId: "nope", puzzle, tzOffset: tz })).status).toBe(400);
    const notToday = m.schedule.gamesForPuzzle(puzzle);
    const other = ["echo", "flinch", "warmer", "landmass", "hue", "tint"].find((g) => !notToday.includes(g))!;
    expect((await call(m.attempts.POST, "/api/attempts", cookie, { gameId: other, puzzle, tzOffset: tz })).status).toBe(409);

    const mine = await (await call(m.attempts.POST, "/api/attempts", cookie, { gameId, puzzle, tzOffset: tz })).json();
    const stranger = await guest();
    const r = await call(m.finish.POST, `/api/attempts/${mine.id}/finish`, stranger, { score: 1, durationMs: 2000, rounds: [] }, { params: Promise.resolve({ id: mine.id }) });
    expect(r.status).toBe(404);
  });

  it("imports local history once, never ranked", async () => {
    const cookie = await guest();
    const results = [
      { gameId: "echo", puzzle: 1, score: 1500, durationMs: 50_000, finishedAt: "2026-12-15T10:00:00Z" },
      { gameId: "nope", puzzle: 1, score: 1, durationMs: 1, finishedAt: "2026-12-15T10:00:00Z" },
    ];
    const r = await call(m.imp.POST, "/api/import", cookie, { results });
    expect(await r.json()).toEqual({ added: 1 });
    const again = await call(m.imp.POST, "/api/import", cookie, { results });
    expect(await again.json()).toEqual({ added: 0 });
    const { rows } = await pool.query("select status from attempt where game_id = 'echo' and puzzle = 1");
    expect(rows.map((x) => x.status)).toEqual(["imported"]);
  });
  it("records practice plays for the admin page, never as dailies", async () => {
    const cookie = await guest();
    const ok = await call(m.plays.POST, "/api/plays", cookie, { gameId: "echo", mode: "practice", score: 900, durationMs: 40_000, difficulty: "hard" });
    expect(ok.status).toBe(201);
    expect((await call(m.plays.POST, "/api/plays", cookie, { gameId: "echo", mode: "daily", score: 1, durationMs: 1 })).status).toBe(400);
    expect((await call(m.plays.POST, "/api/plays", null, { gameId: "echo", mode: "practice", score: 1, durationMs: 1 })).status).toBe(401);
    const { rows } = await pool.query("select mode, status, seed from attempt where id = $1", [(await ok.json()).id]);
    expect(rows[0]).toEqual({ mode: "practice", status: "practice", seed: "practice:hard" });
  });

  it("admin numbers add up", async () => {
    const { adminData } = await import("@/server/admin");
    const { getDb } = await import("@/server/db/client");
    const d = await adminData(getDb()!);
    expect(d.kpis.players).toBeGreaterThan(0);
    expect(d.days).toHaveLength(14);
    expect(d.games.find((g) => g.gameId === "echo")?.practice).toBeGreaterThanOrEqual(1);
  });
});
