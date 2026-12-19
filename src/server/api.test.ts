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
    board: typeof import("@/app/api/leaderboard/route");
    prof: typeof import("@/app/api/profile/route");
    me: typeof import("@/app/api/me/route");
    age: typeof import("@/app/api/me/age/route");
    exp: typeof import("@/app/api/me/export/route");
    del: typeof import("@/app/api/me/delete/route");
    hist: typeof import("@/app/api/me/history/route");
    auth: typeof import("@/app/api/auth/[...all]/route");
    schedule: typeof import("@/platform/schedule");
    daily: typeof import("@/platform/daily");
    picks: typeof import("@/server/daily-picks");
    pickApi: typeof import("@/app/api/daily-picks/route");
  };
  let m: Mod;
  let pool: import("pg").Pool;
  const base = "http://localhost:3000";

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_;
    process.env.BETTER_AUTH_URL = base;
    process.env.BETTER_AUTH_SECRET = "test-secret-test-secret-test-secret-123";
    process.env.RESEND_API_KEY = "re_test"; // switches the email link on; sending is stubbed below
    const pg = await import("pg");
    pool = new pg.default.Pool({ connectionString: URL_ });
    await pool.query("truncate attempt, profile, session, account, verification, daily_pick, \"user\" cascade");
    m = {
      attempts: await import("@/app/api/attempts/route"),
      finish: await import("@/app/api/attempts/[id]/finish/route"),
      imp: await import("@/app/api/import/route"),
      plays: await import("@/app/api/plays/route"),
      board: await import("@/app/api/leaderboard/route"),
      prof: await import("@/app/api/profile/route"),
      me: await import("@/app/api/me/route"),
      age: await import("@/app/api/me/age/route"),
      exp: await import("@/app/api/me/export/route"),
      del: await import("@/app/api/me/delete/route"),
      hist: await import("@/app/api/me/history/route"),
      auth: await import("@/app/api/auth/[...all]/route"),
      schedule: await import("@/platform/schedule"),
      daily: await import("@/platform/daily"),
      picks: await import("@/server/daily-picks"),
      pickApi: await import("@/app/api/daily-picks/route"),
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

  it("ranks counted dailies on the leaderboards, and nothing else", async () => {
    const puzzle = 1;
    const [g1, g2] = m.schedule.gamesForPuzzle(puzzle);
    const players: { cookie: string; id: string }[] = [];
    for (let i = 0; i < 3; i++) {
      const cookie = await guest();
      const token = decodeURIComponent(cookie.split("=")[1]!).split(".")[0];
      const { rows } = await pool.query("select user_id from session where token = $1", [token]);
      players.push({ cookie, id: rows[0].user_id });
    }
    const [a, b, c] = players as [(typeof players)[0], (typeof players)[0], (typeof players)[0]];
    const add = (userId: string, gameId: string, score: number, status = "counted") =>
      pool.query("insert into attempt (id, user_id, game_id, mode, puzzle, seed, status, score, started_at, finished_at) values (gen_random_uuid()::text, $1, $2, 'daily', $3, 's', $4, $5, now(), now())", [userId, gameId, puzzle, status, score]);
    await add(a.id, g1!, 900);
    await add(b.id, g1!, 500);
    await add(c.id, g1!, 100);
    await add(a.id, g2!, 10);
    await add(b.id, g2!, 20);
    await add(c.id, g2!, 99_999, "flagged");

    expect((await call(m.prof.POST, "/api/profile", b.cookie, { name: "H31l Hitler" })).status).toBe(422);
    expect((await call(m.prof.POST, "/api/profile", b.cookie, { name: "  Bea<script>  " })).status).toBe(200);
    const get = async (q: string, cookie: string | null) => {
      const r = await m.board.GET(new Request(`${base}/api/leaderboard?${q}`, { headers: cookie ? { cookie } : {} }));
      return { status: r.status, body: await r.json() };
    };

    const game = await get(`board=game&puzzle=${puzzle}&game=${g1}`, c.cookie);
    expect(game.status).toBe(200);
    expect(game.body.players).toBe(3);
    expect(game.body.top.map((r: { score: number }) => r.score)).toEqual([900, 500, 100]);
    expect(game.body.top[1].name).toBe("Beascript");
    expect(game.body.top[0].name).toMatch(/^Player [0-9A-F]{4}$/);
    expect(game.body.me).toMatchObject({ rank: 3, you: true });
    expect(JSON.stringify(game.body)).not.toContain(a.id);

    // g1: a 1000, b 500, c 0. g2 (c flagged, so 2 players): b 1000, a 0.
    const day = await get(`board=daily&puzzle=${puzzle}`, a.cookie);
    expect(day.body.top.map((r: { score: number; games: number }) => [r.score, r.games])).toEqual([
      [1500, 2],
      [1000, 2],
      [0, 1],
    ]);
    expect(day.body.me.rank).toBe(2);

    const week = await get(`board=weekly&puzzle=${puzzle}`, null);
    expect(week.body.players).toBe(3);
    expect(week.body.me).toBeNull();

    expect((await get(`board=game&puzzle=${puzzle}&game=nope`, null)).status).toBe(400);
    expect((await get(`board=daily&puzzle=999999`, null)).status).toBe(400);
    expect((await get(`board=bogus&puzzle=1`, null)).status).toBe(400);
  });
  describe("saved accounts", () => {
    const sentLinks: string[] = [];
    const realFetch = globalThis.fetch;
    beforeAll(() => {
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        if (String(input).startsWith("https://api.resend.com/")) {
          const body = JSON.parse(String(init?.body)) as { text: string };
          sentLinks.push(body.text.match(/https?:\/\/\S+/)![0]);
          return new Response("{}", { status: 200 });
        }
        return realFetch(input, init);
      }) as typeof fetch;
    });
    afterAll(() => {
      globalThis.fetch = realFetch;
    });

    const userOf = async (cookie: string) => {
      const token = decodeURIComponent(cookie.split("=")[1]!).split(".")[0];
      const { rows } = await pool.query("select user_id from session where token = $1", [token]);
      return rows[0]?.user_id as string;
    };
    const play = (userId: string, gameId: string, puzzle: number, score: number) =>
      pool.query("insert into attempt (id, user_id, game_id, mode, puzzle, seed, status, score, started_at, finished_at) values (gen_random_uuid()::text, $1, $2, 'daily', $3, 's', 'counted', $4, now(), now())", [userId, gameId, puzzle, score]);
    const get = async (h: (req: Request) => Promise<Response>, path: string, cookie: string) => h(new Request(`${base}${path}`, { headers: { cookie } }));

    /** Asks for an email link as this guest and opens it in the same browser. Returns the new cookie. */
    async function saveWithEmail(cookie: string, email: string): Promise<string> {
      const r = await m.auth.POST(
        new Request(`${base}/api/auth/sign-in/magic-link`, { method: "POST", headers: { "content-type": "application/json", origin: base, cookie }, body: JSON.stringify({ email, callbackURL: "/profile?saved=1" }) }),
      );
      expect(r.status).toBe(200);
      const link = sentLinks.pop()!;
      expect(link).toContain("/api/auth/magic-link/verify");
      const v = await m.auth.GET(new Request(link, { headers: { cookie } }));
      expect([302, 303, 307]).toContain(v.status);
      const set = v.headers.get("set-cookie") ?? "";
      const pair = set.split(/,(?=\s*[\w.-]+=)/).map((c) => c.trim().split(";")[0]!).find((c) => c.includes("session_token=") && !c.endsWith("="));
      expect(pair).toBeTruthy();
      return pair!;
    }

    it("saves a guest with an email link, keeping plays, name and age", async () => {
      const [g1, g2] = m.schedule.gamesForPuzzle(2) as [string, string];
      const a = await guest();
      const aId = await userOf(a);
      await play(aId, g1, 2, 700);
      await call(m.prof.POST, "/api/profile", a, { name: "Ann" });
      expect((await (await get(m.me.GET, "/api/me", a)).json()).saved).toBe(false);
      expect((await call(m.age.POST, "/api/me/age", a, { over13: false })).status).toBe(403);
      expect((await call(m.age.POST, "/api/me/age", a, { over13: true })).status).toBe(200);

      const saved = await saveWithEmail(a, "ann@example.com");
      const me = await (await get(m.me.GET, "/api/me", saved)).json();
      expect(me).toMatchObject({ saved: true, email: "ann@example.com", name: "Ann", ageOk: true });
      const accountId = await userOf(saved);
      expect(accountId).not.toBe(aId);
      const { rows } = await pool.query("select user_id from attempt where game_id = $1 and puzzle = 2 and score = 700", [g1]);
      expect(rows.map((x) => x.user_id)).toEqual([accountId]);

      // Second device: a new guest plays the same daily (the account's run wins) and another one.
      const b = await guest();
      const bId = await userOf(b);
      await play(bId, g1, 2, 999);
      await play(bId, g2, 2, 50);
      const again = await saveWithEmail(b, "ann@example.com");
      expect(await userOf(again)).toBe(accountId);
      const hist = await (await get(m.hist.GET, "/api/me/history", again)).json();
      expect(hist.results.map((r: { score: number }) => r.score).sort()).toEqual([50, 700]);
      const { rows: gone } = await pool.query('select 1 from "user" where id = $1', [bId]);
      expect(gone).toHaveLength(0);

      const ex = await get(m.exp.GET, "/api/me/export", again);
      expect(ex.headers.get("content-disposition")).toContain("attachment");
      const data = await ex.json();
      expect(data.account.email).toBe("ann@example.com");
      expect(data.plays).toHaveLength(2);
      expect(JSON.stringify(data.plays)).not.toContain("userId");

      expect((await call(m.del.POST, "/api/me/delete", again, {})).status).toBe(400);
      const del = await call(m.del.POST, "/api/me/delete", again, { confirm: "delete" });
      expect(del.status).toBe(200);
      const { rows: left } = await pool.query("select count(*)::int as n from attempt where user_id = $1", [accountId]);
      expect(left[0].n).toBe(0);
      expect((await get(m.hist.GET, "/api/me/history", again)).status).toBe(401);
    });

    it("lets the admin reset a name", async () => {
      const { resetName } = await import("@/server/accounts");
      const { getDb } = await import("@/server/db/client");
      const c = await guest();
      await call(m.prof.POST, "/api/profile", c, { name: "Rude" });
      const id = await userOf(c);
      await resetName(getDb()!, id);
      const { rows } = await pool.query("select name from profile where user_id = $1", [id]);
      expect(rows[0].name).toBe("");
    });
  });
  it("admin picks change which games count today, and can be undone", async () => {
    const { getDb } = await import("@/server/db/client");
    const db = getDb()!;
    const puzzle = todayPuzzle();
    const dateKey = m.daily.dateKeyOf(new Date());
    const before = m.schedule.gamesForPuzzle(puzzle);
    const trio = ["borders", "hue", "tint"].map((g, i) => (before.includes(g) ? ["continental", "lastorders", "clash"][i]! : g));
    expect(await m.picks.savePick(db, "2020-01-01", trio)).toEqual({ error: "past-date" });
    expect(await m.picks.savePick(db, dateKey, [trio[0], trio[0], trio[1]])).toEqual({ error: "bad-games" });
    expect(await m.picks.savePick(db, m.picks.stockholmToday(), trio)).toEqual({ ok: true });
    const api = await (await m.pickApi.GET()).json();
    expect(api.picks[m.picks.stockholmToday()]).toEqual(trio);

    if (m.picks.stockholmToday() === dateKey) {
      m.picks.resetPicksCache(); // as on a fresh server instance: the start call must read the database
      const cookie = await guest();
      expect((await call(m.attempts.POST, "/api/attempts", cookie, { gameId: trio[2], puzzle, tzOffset: tz })).status).toBe(201);
      expect((await call(m.attempts.POST, "/api/attempts", cookie, { gameId: before[0], puzzle, tzOffset: tz })).status).toBe(409);
    }
    expect(await m.picks.savePick(db, m.picks.stockholmToday(), null)).toEqual({ ok: true });
    expect(m.schedule.gamesForPuzzle(m.daily.puzzleNumberFor(m.picks.stockholmToday()))).not.toEqual(trio);
  });
});
