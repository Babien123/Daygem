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
    rate: typeof import("@/app/api/ratings/route");
    board: typeof import("@/app/api/leaderboard/route");
    prof: typeof import("@/app/api/profile/route");
    me: typeof import("@/app/api/me/route");
    age: typeof import("@/app/api/me/age/route");
    exp: typeof import("@/app/api/me/export/route");
    del: typeof import("@/app/api/me/delete/route");
    hist: typeof import("@/app/api/me/history/route");
    league: typeof import("@/app/api/league/route");
    auth: typeof import("@/app/api/auth/[...all]/route");
    schedule: typeof import("@/platform/schedule");
    daily: typeof import("@/platform/daily");
    picks: typeof import("@/server/daily-picks");
    pickApi: typeof import("@/app/api/daily-picks/route");
    popular: typeof import("@/app/api/popular/route");
    lib: typeof import("@/app/api/me/library/route");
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
    await pool.query("truncate game_rating, attempt, profile, session, account, verification, daily_pick, \"user\" cascade");
    m = {
      attempts: await import("@/app/api/attempts/route"),
      finish: await import("@/app/api/attempts/[id]/finish/route"),
      imp: await import("@/app/api/import/route"),
      plays: await import("@/app/api/plays/route"),
      rate: await import("@/app/api/ratings/route"),
      board: await import("@/app/api/leaderboard/route"),
      prof: await import("@/app/api/profile/route"),
      me: await import("@/app/api/me/route"),
      age: await import("@/app/api/me/age/route"),
      exp: await import("@/app/api/me/export/route"),
      del: await import("@/app/api/me/delete/route"),
      hist: await import("@/app/api/me/history/route"),
      league: await import("@/app/api/league/route"),
      auth: await import("@/app/api/auth/[...all]/route"),
      schedule: await import("@/platform/schedule"),
      daily: await import("@/platform/daily"),
      picks: await import("@/server/daily-picks"),
      pickApi: await import("@/app/api/daily-picks/route"),
      popular: await import("@/app/api/popular/route"),
      lib: await import("@/app/api/me/library/route"),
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

  it("keeps one star rating per player and game, the latest wins", async () => {
    const cookie = await guest();
    expect((await call(m.rate.POST, "/api/ratings", null, { gameId: "echo", stars: 4 })).status).toBe(401);
    expect((await call(m.rate.POST, "/api/ratings", cookie, { gameId: "echo", stars: 6 })).status).toBe(400);
    expect((await call(m.rate.POST, "/api/ratings", cookie, { gameId: "echo", stars: 2.5 })).status).toBe(400);
    expect((await call(m.rate.POST, "/api/ratings", cookie, { gameId: "nope", stars: 3 })).status).toBe(400);
    expect((await call(m.rate.POST, "/api/ratings", cookie, { gameId: "echo", stars: 3, plays: 1 })).status).toBe(200);
    expect((await call(m.rate.POST, "/api/ratings", cookie, { gameId: "echo", stars: 5, plays: 2 })).status).toBe(200);
    const other = await guest();
    expect((await call(m.rate.POST, "/api/ratings", other, { gameId: "echo", stars: 2 })).status).toBe(200);
    const { ratingsOverview } = await import("@/server/ratings");
    const { getDb } = await import("@/server/db/client");
    const echo = (await ratingsOverview(getDb()!)).find((r) => r.gameId === "echo");
    expect(echo).toMatchObject({ ratings: 2, average: 3.5, counts: [0, 1, 0, 0, 1] });
    // "What was wrong?" picks: kept for low ratings only, unknown ones dropped.
    expect((await call(m.rate.POST, "/api/ratings", other, { gameId: "echo", stars: 1, reasons: ["boring", "bug", "boring", "<x>"] })).status).toBe(200);
    expect((await call(m.rate.POST, "/api/ratings", cookie, { gameId: "echo", stars: 5, reasons: ["boring"] })).status).toBe(200);
    const again = (await ratingsOverview(getDb()!)).find((r) => r.gameId === "echo");
    expect(again?.reasons.map((w) => w.id).sort()).toEqual(["boring", "bug"]);
    // The averages reach the library (cards and Trending) through /api/popular.
    const pop = await (await m.popular.GET()).json();
    expect(pop.ratings.echo).toEqual({ avg: 3, n: 2 });
  });

  it("counts player-days for Trending and category order: replays count once, imported results not at all", async () => {
    const a = await guest();
    const b = await guest();
    for (let i = 0; i < 3; i++) expect((await call(m.plays.POST, "/api/plays", a, { gameId: "pairs", mode: "practice", score: 500, durationMs: 30_000 })).status).toBe(201);
    expect((await call(m.plays.POST, "/api/plays", b, { gameId: "pairs", mode: "practice", score: 500, durationMs: 30_000 })).status).toBe(201);
    const r = await m.popular.GET();
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toContain("s-maxage");
    const body = await r.json();
    expect(body.days).toBe(30);
    expect(body.counts.pairs).toBe(2);
    // The imported echo result above doesn't count; the practice echo run does.
    expect(body.counts.echo).toBe(1);
    // Played today, so full weight.
    expect(body.trend.pairs).toBe(2);
  });

  it("trending weighs recent days more than old ones", async () => {
    const { playStats } = await import("@/server/popular");
    const { getDb } = await import("@/server/db/client");
    const { rows } = await pool.query("select id from \"user\" limit 1");
    const day = (n: number) => new Date(Date.now() - n * 86_400_000);
    for (const [i, n] of [[1, 14], [2, 20], [3, 40]] as const) {
      await pool.query("insert into attempt (id, user_id, game_id, mode, seed, status, score, started_at, finished_at) values ($1, $2, 'oldhit', 'practice', 'practice', 'practice', 1, $3, $3)", [`old${i}`, rows[0].id, day(n)]);
    }
    const s = await playStats(getDb()!);
    expect(s.counts.oldhit).toBe(2); // the 40-day-old one is outside the window
    expect(s.trend.oldhit).toBeLessThan(0.5);
  });

  it("keeps Favorites and Continue playing on the account; the newest favourites list wins", async () => {
    const cookie = await guest();
    const put = (body: unknown) => m.lib.PUT(new Request(`${base}/api/me/library`, { method: "PUT", headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) }));
    const lib = async () => (await m.lib.GET(new Request(`${base}/api/me/library`, { headers: { cookie } }))).json();
    expect((await m.lib.GET(new Request(`${base}/api/me/library`))).status).toBe(401);
    expect(await lib()).toMatchObject({ favorites: [], favoritesAt: null, recent: [] });

    const t1 = new Date(Date.now() - 60_000).toISOString();
    const r1 = await put({ favorites: ["echo", "nope", "outline", "echo"], at: t1 });
    expect(r1.status).toBe(200);
    expect((await r1.json()).favorites).toEqual(["echo", "outline"]);
    // An older list from a device that was offline loses, and gets the stored one back.
    const stale = await (await put({ favorites: ["tint"], at: new Date(Date.now() - 120_000).toISOString() })).json();
    expect(stale).toEqual({ favorites: ["echo", "outline"], favoritesAt: t1 });
    // A clock in the future is stored as now, so it can't lock the list.
    const future = await (await put({ favorites: ["pop"], at: new Date(Date.now() + 86_400_000).toISOString() })).json();
    expect(new Date(future.favoritesAt).getTime()).toBeLessThanOrEqual(Date.now());
    expect((await put({ favorites: "echo" })).status).toBe(400);

    await call(m.plays.POST, "/api/plays", cookie, { gameId: "tint", mode: "practice", score: 10, durationMs: 20_000 });
    await call(m.plays.POST, "/api/plays", cookie, { gameId: "pop", mode: "practice", score: 10, durationMs: 20_000 });
    const after = await lib();
    expect(after.favorites).toEqual(["pop"]);
    expect(after.recent.map((r: { gameId: string }) => r.gameId).sort()).toEqual(["pop", "tint"]);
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
    // The results screen's extras: the rows around you, a coarse histogram, median, best, runs played.
    expect(game.body.near.map((r: { rank: number; you?: boolean }) => [r.rank, !!r.you])).toEqual([[1, false], [2, false], [3, true]]);
    expect(game.body.dist).toMatchObject({ lo: 0, hi: 1000 });
    expect(game.body.dist.counts).toHaveLength(30);
    expect(game.body.dist.counts.reduce((x: number, y: number) => x + y, 0)).toBe(3);
    expect(game.body.median).toBe(500);
    expect(game.body.best).toBe(900);
    expect(game.body.runs).toBe(3); // three finished dailies of g1 on that puzzle; g2's don't count here
    expect((await get(`board=game&puzzle=${puzzle}&game=${g1}`, null)).body.near).toEqual([]);
    expect((await get(`board=daily&puzzle=${puzzle}`, a.cookie)).body.dist).toBeUndefined();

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
  describe("best runs on every game's boards", () => {
    const board = async (q: string, cookie: string | null) => {
      const r = await m.board.GET(new Request(`${base}/api/leaderboard?${q}`, { headers: cookie ? { cookie } : {} }));
      return { status: r.status, body: await r.json() };
    };
    const finish = async (cookie: string, id: string, score: number) => {
      await pool.query("update attempt set started_at = now() - interval '1 minute' where id = $1", [id]);
      const f = await call(m.finish.POST, `/api/attempts/${id}/finish`, cookie, { score, durationMs: 30_000, rounds: [] }, { params: Promise.resolve({ id }) });
      return (await f.json()) as { id: string; status: string };
    };
    /** One free-play run (or another go at a daily) through the routes. */
    async function run(cookie: string, gameId: string, score: number, extra: Record<string, unknown> = {}) {
      const a = await call(m.attempts.POST, "/api/attempts", cookie, { mode: "practice", gameId, tzOffset: tz, ...extra });
      expect(a.status).toBe(201);
      return finish(cookie, (await a.json()).id, score);
    }

    it("free play counts today, this week, this month and all time, and the best run wins", async () => {
      const puzzle = todayPuzzle();
      const game = "capitals"; // has themes, and isn't in the fixed Daily Set
      await pool.query("delete from attempt where game_id = $1", [game]);
      const [a, b] = [await guest(), await guest()];
      await run(b, game, 600);
      expect((await run(a, game, 500)).status).toBe("counted");
      const better = await run(a, game, 800);
      const worse = await run(a, game, 300);
      for (const range of ["day", "week", "month", "all"]) {
        const { status, body } = await board(`board=game&game=${game}&puzzle=${puzzle}&range=${range}`, a);
        expect(status).toBe(200);
        expect(body.range).toBe(range);
        expect(body.top.map((r: { score: number }) => r.score)).toEqual([800, 600]);
        expect(body.me).toMatchObject({ rank: 1, score: 800 });
      }
      // Yesterday's board doesn't have today's runs.
      expect((await board(`board=game&game=${game}&puzzle=${puzzle - 1}`, a)).body.players).toBe(0);

      const q = `board=game&game=${game}&puzzle=${puzzle}`;
      expect((await board(`${q}&run=${better.id}`, a)).body.run).toEqual({ status: "counted", score: 800, previousBest: 500, previousRank: 2 });
      expect((await board(`${q}&run=${worse.id}`, a)).body.run).toEqual({ status: "counted", score: 300, previousBest: 800, previousRank: 1 });
      expect((await board(`${q}&run=${better.id}`, b)).body.run).toBeNull();
      expect((await board(`${q}&run=${better.id}`, null)).body.run).toBeNull();
    });

    it("every game on the site has all four boards, daily or not", { timeout: 120_000 }, async () => {
      const { LIVE_GAMES } = await import("@/games/registry");
      const puzzle = todayPuzzle();
      const c = await guest();
      const missing: string[] = [];
      for (const g of LIVE_GAMES) {
        await pool.query("delete from attempt where game_id = $1", [g.id]);
        const done = await run(c, g.id, 700);
        for (const range of ["day", "week", "month", "all"]) {
          const { body } = await board(`board=game&game=${g.id}&puzzle=${puzzle}&range=${range}&run=${done.id}`, c);
          if (done.status !== "counted" || body.range !== range || body.me?.score !== 700 || body.me.rank !== 1) missing.push(`${g.id} ${range}`);
        }
        await pool.query("delete from attempt where game_id = $1", [g.id]);
      }
      expect(missing).toEqual([]);
    });

    it("a board nobody picked a tab on opens on all time until five have played today", async () => {
      const { MIN_TODAY } = await import("@/platform/board-range");
      const puzzle = todayPuzzle();
      const game = "pinpoint";
      await pool.query("delete from attempt where game_id = $1", [game]);
      const q = `board=game&game=${game}&puzzle=${puzzle}&range=auto`;
      const old = await guest();
      const { id } = await run(old, game, 900);
      await pool.query("update attempt set puzzle = puzzle - 40 where id = $1", [id]);

      const first = await guest();
      const mine = await run(first, game, 500);
      const quiet = (await board(`${q}&run=${mine.id}`, first)).body;
      expect(quiet).toMatchObject({ range: "all", players: 2, me: { rank: 2 }, run: { status: "counted", previousBest: null } });
      for (let i = 2; i < MIN_TODAY; i++) await run(await guest(), game, 100 * i);
      expect((await board(q, first)).body.range).toBe("all");
      await run(await guest(), game, 50);
      expect((await board(q, first)).body).toMatchObject({ range: "day", players: MIN_TODAY, me: { rank: 1 } });
      // A tab you pick is always the one you get.
      expect((await board(q.replace("auto", "week"), first)).body.range).toBe("week");
      await pool.query("delete from attempt where game_id = $1", [game]);
    });

    it("an old run is on the all-time board only", async () => {
      const puzzle = todayPuzzle() + 400;
      const id = "old-run-user";
      await pool.query(`insert into "user" (id, name, email, email_verified, is_anonymous) values ($1, 'x', $2, false, true)`, [id, `${id}@t.test`]);
      await pool.query("insert into attempt (id, user_id, game_id, mode, puzzle, seed, status, score, started_at, finished_at) values ('old-run', $1, 'pinpoint', 'practice', 1, 's', 'counted', 77, now(), now())", [id]);
      const { rangeDays } = await import("@/platform/board-range");
      const { gameBests } = await import("@/server/bests");
      const { getDb } = await import("@/server/db/client");
      const at = (range: "day" | "week" | "month" | "all") => gameBests(getDb()!, { gameId: "pinpoint", variant: "", days: rangeDays(range, puzzle) });
      expect(await at("month")).toEqual([]);
      expect(await at("all")).toEqual([{ userId: id, score: 77 }]);
    });

    it("each theme or difficulty has its own board, and bad ones are refused", async () => {
      const puzzle = todayPuzzle();
      const c = await guest();
      await run(c, "capitals", 40, { theme: "europe" });
      const europe = await board(`board=game&game=capitals&puzzle=${puzzle}&variant=%40europe`, c);
      expect(europe.body).toMatchObject({ variant: "@europe", players: 1, me: { score: 40 } });
      expect((await board(`board=game&game=capitals&puzzle=${puzzle}`, c)).body.me).toBeNull();

      expect((await board(`board=game&game=capitals&puzzle=${puzzle}&variant=%40nowhere`, c)).status).toBe(400);
      expect((await board(`board=game&game=capitals&puzzle=${puzzle}&range=year`, c)).status).toBe(400);
      const bad = (body: Record<string, unknown>) => call(m.attempts.POST, "/api/attempts", c, { mode: "practice", tzOffset: tz, ...body });
      expect((await bad({ gameId: "capitals", theme: "nowhere" })).status).toBe(400);
      expect((await bad({ gameId: "nope" })).status).toBe(400);
      expect((await bad({ gameId: "capitals", tzOffset: 9999 })).status).toBe(400);
    });

    it("a better replay of a daily raises the Daily Set board and the league", async () => {
      const puzzle = todayPuzzle();
      const gameId = m.schedule.gamesForPuzzle(puzzle)[2]!;
      await pool.query("delete from attempt where puzzle = $1", [puzzle]);
      const [a, b] = [await guest(), await guest()];
      const daily = async (cookie: string, score: number) => {
        const s = await call(m.attempts.POST, "/api/attempts", cookie, { gameId, puzzle, tzOffset: tz });
        return finish(cookie, (await s.json()).id, score);
      };
      await daily(a, 400);
      await daily(b, 500);
      expect((await board(`board=daily&puzzle=${puzzle}`, a)).body.me.rank).toBe(2);
      await run(a, gameId, 700);
      expect((await board(`board=daily&puzzle=${puzzle}`, a)).body.me).toMatchObject({ rank: 1, games: 1 });
      const league = await (await m.league.GET(new Request(`${base}/api/league?puzzle=${puzzle}`, { headers: { cookie: a } }))).json();
      const mine = league.group.members.find((x: { you?: boolean }) => x.you).key;
      expect(league.group.scores.filter((x: { key: string }) => x.key === mine).map((x: { score: number }) => x.score)).toEqual([700]);
      // Another device gets the best run, once.
      const hist = await (await m.hist.GET(new Request(`${base}/api/me/history`, { headers: { cookie: a } }))).json();
      expect(hist.results.map((r: { score: number }) => r.score)).toEqual([700]);
    });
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

      const favs = (cookie: string, favorites: string[]) =>
        m.lib.PUT(new Request(`${base}/api/me/library`, { method: "PUT", headers: { "content-type": "application/json", cookie }, body: JSON.stringify({ favorites, at: new Date().toISOString() }) }));
      await favs(a, ["echo", "tint"]);
      const saved = await saveWithEmail(a, "ann@example.com");
      const me = await (await get(m.me.GET, "/api/me", saved)).json();
      expect(me).toMatchObject({ saved: true, email: "ann@example.com", name: "Ann", ageOk: true });
      const accountId = await userOf(saved);
      expect(accountId).not.toBe(aId);
      const { rows } = await pool.query("select user_id from attempt where game_id = $1 and puzzle = 2 and score = 700", [g1]);
      expect(rows.map((x) => x.user_id)).toEqual([accountId]);

      // Second device: a new guest plays the same daily (the better run wins) and another one.
      const b = await guest();
      const bId = await userOf(b);
      await favs(b, ["outline", "echo"]);
      await play(bId, g1, 2, 999);
      await play(bId, g2, 2, 50);
      const again = await saveWithEmail(b, "ann@example.com");
      expect(await userOf(again)).toBe(accountId);
      // Both devices' hearts survive the sign-in.
      const merged = await (await get(m.lib.GET, "/api/me/library", again)).json();
      expect(merged.favorites).toEqual(["echo", "tint", "outline"]);
      const hist = await (await get(m.hist.GET, "/api/me/history", again)).json();
      expect(hist.results.map((r: { score: number }) => r.score).sort((x: number, y: number) => x - y)).toEqual([50, 999]);
      const { rows: gone } = await pool.query('select 1 from "user" where id = $1', [bId]);
      expect(gone).toHaveLength(0);

      const ex = await get(m.exp.GET, "/api/me/export", again);
      expect(ex.headers.get("content-disposition")).toContain("attachment");
      const data = await ex.json();
      expect(data.account.email).toBe("ann@example.com");
      expect(data.plays).toHaveLength(3); // both runs of the shared daily are kept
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
  describe("real leagues", () => {
    const userOf = async (cookie: string) => {
      const token = decodeURIComponent(cookie.split("=")[1]!).split(".")[0];
      const { rows } = await pool.query("select user_id from session where token = $1", [token]);
      return rows[0]?.user_id as string;
    };
    /** Plays today's first daily through the routes and returns its final status. */
    async function playDaily(cookie: string, score: number, durationMs = 30_000, gameIndex = 0) {
      const puzzle = todayPuzzle();
      const gameId = m.schedule.gamesForPuzzle(puzzle)[gameIndex]!;
      const a = await (await call(m.attempts.POST, "/api/attempts", cookie, { gameId, puzzle, tzOffset: tz })).json();
      await pool.query("update attempt set started_at = now() - interval '5 minutes' where id = $1", [a.id]);
      const f = await call(m.finish.POST, `/api/attempts/${a.id}/finish`, cookie, { score, durationMs, rounds: [] }, { params: Promise.resolve({ id: a.id }) });
      return { ...(await f.json()), gameId, puzzle };
    }
    const league = async (cookie: string) => (await m.league.GET(new Request(`${base}/api/league?puzzle=${todayPuzzle()}`, { headers: { cookie } }))).json();

    it("a counted daily puts you in a group; the group shows real players and no user ids", async () => {
      await pool.query("delete from league_member; delete from league_group");
      const a = await guest();
      const before = await league(a);
      expect(before.placed).toBe(false);
      expect((await playDaily(a, 1200)).status).toBe("counted");
      const b = await guest();
      await playDaily(b, 800);
      const la = await league(a);
      expect(la.placed).toBe(true);
      expect(la.period.kind).toBe("week");
      expect(la.group.members).toHaveLength(2);
      expect(la.group.members.filter((x: { you?: boolean }) => x.you)).toHaveLength(1);
      expect(la.group.scores.map((x: { score: number }) => x.score).sort()).toEqual([1200, 800].sort());
      const lb = await league(b);
      expect(lb.group.id).toBe(la.group.id);
      expect(JSON.stringify(la)).not.toContain(await userOf(a));
    });

    it("a full group of 25 opens a new one", async () => {
      const { ensureMember } = await import("@/server/leagues");
      const { getDb } = await import("@/server/db/client");
      await pool.query("delete from league_member; delete from league_group");
      const ids: string[] = [];
      for (let i = 0; i < 26; i++) {
        const id = `lg-user-${i}`;
        await pool.query(`insert into "user" (id, name, email, email_verified, is_anonymous) values ($1, 'x', $2, false, true) on conflict do nothing`, [id, `${id}@t.test`]);
        ids.push(id);
      }
      const groups = await Promise.all(ids.map((id) => ensureMember(getDb()!, id, todayPuzzle())));
      const counts = new Map<string, number>();
      for (const g of groups) counts.set(g, (counts.get(g) ?? 0) + 1);
      expect([...counts.values()].sort((x, y) => y - x)).toEqual([25, 1]);
    });

    it("the top five of last week's group move up a tier", async () => {
      const { tierFor } = await import("@/server/leagues");
      const { periodFor } = await import("@/platform/league-period");
      const { getDb } = await import("@/server/db/client");
      await pool.query("delete from league_member; delete from league_group");
      // The site launched recently, so "last week" is this week, seen from three weeks ahead.
      const old = periodFor(todayPuzzle(), "week");
      await pool.query(`insert into league_group (id, period, tier) values ('old-grp', $1, 1)`, [old.id]);
      // A third, middling player keeps the group's median (what practice rivals play at) between the two.
      for (const [i, score] of [99_000, 10, 50_000].entries()) {
        const id = `lg-user-${i}`;
        await pool.query(`insert into league_member (period, user_id, group_id, tier) values ($1, $2, 'old-grp', 1)`, [old.id, id]);
        // Every set game of every day that week: player 0 beats everyone, player 1 no one.
        for (const day of old.puzzles.filter((x) => x >= 1))
          for (const g of m.schedule.gamesForPuzzle(day))
            await pool.query("insert into attempt (id, user_id, game_id, mode, puzzle, seed, status, score, started_at, finished_at) values (gen_random_uuid()::text, $1, $2, 'daily', $3, 's', 'counted', $4, now(), now())", [id, g, day, score]);
      }
      const later = new Date(Date.now() + 21 * 86_400_000);
      const top = await tierFor(getDb()!, "lg-user-0", periodFor(todayPuzzle() + 21, "week"), later);
      expect(top.tier).toBe(2);
      expect(top.last).toMatchObject({ tier: 1, rank: 1, moved: "up" });
      expect(top.last?.id).toMatch(/^w\d+$/);
      const { rows } = await pool.query("select user_id, final_rank, moved from league_member where group_id = 'old-grp' order by final_rank");
      expect(rows[0]).toMatchObject({ user_id: "lg-user-0", final_rank: 1, moved: "up" });
      expect(rows.at(-1)).toMatchObject({ user_id: "lg-user-1", final_rank: 25, moved: "down" });
    });

    it("holds a score far above everyone for review until the admin counts it", async () => {
      const { reviewAttempt } = await import("@/server/attempts");
      const { getDb } = await import("@/server/db/client");
      const puzzle = todayPuzzle();
      const gameId = m.schedule.gamesForPuzzle(puzzle)[1]!;
      await pool.query("delete from attempt where game_id = $1 and mode = 'daily'", [gameId]);
      for (let i = 0; i < 25; i++) {
        await pool.query("insert into attempt (id, user_id, game_id, mode, puzzle, seed, status, score, duration_ms, started_at, finished_at) values (gen_random_uuid()::text, $1, $2, 'daily', $3, 's', 'counted', $4, 40000, now(), now())", [`lg-user-${i}`, gameId, puzzle - 1 - (i % 5), 900 + i * 10]);
      }
      const c = await guest();
      const r = await playDaily(c, 50_000, 30_000, 1);
      expect(r.status).toBe("review");
      const board = await (await m.board.GET(new Request(`${base}/api/leaderboard?board=game&puzzle=${puzzle}&game=${gameId}`, { headers: { cookie: c } }))).json();
      expect(board.me).toBeNull();
      const row = await reviewAttempt(getDb()!, r.id, "approve");
      expect(row?.status).toBe("counted");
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
    expect(await m.picks.savePick(db, m.picks.stockholmToday(), [trio[0], trio[0], trio[1]])).toEqual({ error: "bad-games" });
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

  it("sends the daily reminder once a day, to players who haven't finished the set", async () => {
    const api = await import("@/app/api/reminders/route");
    const { sendDueReminders } = await import("@/server/reminders");
    const { getDb } = await import("@/server/db/client");
    const { dateKeyIn } = await import("@/platform/reminder-time");
    const db = getDb()!;
    await pool.query("truncate push_reminder");
    const p256dh = Buffer.alloc(65, 4).toString("base64url");
    const auth = Buffer.alloc(16, 1).toString("base64url");
    const sub = (id: string, more = {}) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${id}`, p256dh, auth, timeZone: "Europe/Stockholm", hour: 8, ...more });

    expect((await (await api.GET()).json()).key).toHaveLength(87);
    expect((await call(api.POST, "/api/reminders", null, sub("a"))).status).toBe(401);
    const [a, b, c] = [await guest(), await guest(), await guest()];
    expect((await call(api.POST, "/api/reminders", a, sub("a", { endpoint: "https://localhost/x" }))).status).toBe(400);
    expect((await call(api.POST, "/api/reminders", a, sub("a", { hour: 3 }))).status).toBe(400);
    expect((await call(api.POST, "/api/reminders", a, sub("a", { timeZone: "Mars/Base" }))).status).toBe(400);
    expect((await call(api.POST, "/api/reminders", a, sub("a", { p256dh: "short" }))).status).toBe(400);
    expect((await call(api.POST, "/api/reminders", a, sub("a", { hour: 18 }))).status).toBe(200);
    expect((await call(api.POST, "/api/reminders", a, sub("a"))).status).toBe(200); // moves the time, no second row
    expect((await call(api.POST, "/api/reminders", b, sub("b"))).status).toBe(200);
    expect((await call(api.POST, "/api/reminders", c, sub("c"))).status).toBe(200);
    expect((await pool.query("select hour from push_reminder")).rows).toEqual([{ hour: 8 }, { hour: 8 }, { hour: 8 }]);

    // Tomorrow or today, 08:20 in Stockholm. B has finished all of that day's games already.
    const due = (await pool.query("select next_at, user_id from push_reminder where endpoint like '%/b'")).rows[0];
    const at = new Date(due.next_at.getTime() + 20 * 60_000);
    const puzzle = m.daily.puzzleNumberFor(dateKeyIn(at, "Europe/Stockholm"));
    for (const g of m.schedule.gamesForPuzzle(puzzle))
      await pool.query("insert into attempt (id, user_id, game_id, mode, puzzle, seed, status, score, finished_at) values (gen_random_uuid()::text, $1, $2, 'daily', $3, 's', 'counted', 1, now())", [due.user_id, g, puzzle]);

    const got: string[] = [];
    const send = async (to: { endpoint: string }, msg: { body: string }) => {
      got.push(`${to.endpoint.slice(-1)} ${msg.body}`);
      return to.endpoint.endsWith("c") ? ("gone" as const) : ("sent" as const);
    };
    expect(await sendDueReminders(db, { now: new Date(due.next_at.getTime() - 60_000), send })).toEqual({ sent: 0, skipped: 0, gone: 0, failed: 0 });
    // Two calls at the same moment still send one message each.
    const two = await Promise.all([sendDueReminders(db, { now: at, send }), sendDueReminders(db, { now: at, send })]);
    expect(two[0].sent + two[1].sent).toBe(1);
    expect(two[0].skipped + two[1].skipped).toBe(1);
    expect(two[0].gone + two[1].gone).toBe(1);
    const { gameById } = await import("@/games/registry");
    const first = gameById(m.schedule.gamesForPuzzle(puzzle)[0]!)!.title;
    expect(got.sort().map((x) => x[0])).toEqual(["a", "c"]);
    expect(got[0]).toMatch(new RegExp(`^a ${first}, .+ and .+\\. New until midnight\\.$`));
    // C's browser is gone, so its row is too. The next day A is due again; five hours late is not sent.
    expect((await pool.query("select count(*)::int as n from push_reminder")).rows[0].n).toBe(2);
    const late = await sendDueReminders(db, { now: new Date(at.getTime() + 29 * 3_600_000), send });
    expect(late).toEqual({ sent: 0, skipped: 2, gone: 0, failed: 0 });

    expect((await call(api.DELETE, "/api/reminders", a, { endpoint: sub("a").endpoint })).status).toBe(200);
    expect((await pool.query("select count(*)::int as n from push_reminder")).rows[0].n).toBe(1);
  });
});
