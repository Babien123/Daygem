import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deviceOf, isBot, pageOf, sourceOf } from "./visits";

const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  pixel: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
  tab: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
};

describe("visitor counting", () => {
  it("tells phones, tablets and computers apart", () => {
    expect(deviceOf(UA.iphone)).toBe("phone");
    expect(deviceOf(UA.pixel)).toBe("phone");
    expect(deviceOf(UA.tab)).toBe("tablet");
    expect(deviceOf(UA.windows)).toBe("computer");
    expect(deviceOf(UA.mac)).toBe("computer");
  });

  it("leaves robots out and lets every real browser in", () => {
    for (const ua of Object.values(UA)) expect(isBot(ua)).toBe(false);
    for (const ua of ["", "Googlebot/2.1", "facebookexternalhit/1.1", "Mozilla/5.0 HeadlessChrome/140.0", "curl/8.0", "WhatsApp/2.23"]) expect(isBot(ua)).toBe(true);
  });

  it("names where a visit came from", () => {
    expect(sourceOf(UA.iphone, "www.google.se", undefined)).toBe("Google");
    expect(sourceOf(UA.iphone, "l.instagram.com", undefined)).toBe("Instagram");
    expect(sourceOf(`${UA.iphone} musical_ly_38.0 BytedanceWebview`, undefined, undefined)).toBe("TikTok");
    expect(sourceOf(UA.iphone, "example.com", "YouTube")).toBe("YouTube");
    expect(sourceOf(UA.iphone, "example.com", undefined)).toBe("example.com");
    expect(sourceOf(UA.iphone, undefined, undefined)).toBeNull();
    expect(sourceOf(UA.iphone, "<script>", { a: 1 })).toBeNull();
  });

  it("accepts pages and real games only", () => {
    expect(pageOf("/")).toEqual({ page: "home", gameId: null });
    expect(pageOf("/play/hue")).toEqual({ page: "play", gameId: "hue" });
    expect(pageOf("/categories/memory")).toEqual({ page: "categories", gameId: null });
    for (const p of ["/play/nope", "/admin", "/admin/visitors", "/%3Cb%3E", "home", 7, undefined]) expect(pageOf(p)).toBeNull();
  });
});

const URL_ = process.env.TEST_DATABASE_URL;
describe.skipIf(!URL_)("visitor counting (real database)", () => {
  let pool: import("pg").Pool;
  let db: import("./db/client").Db;
  let v: typeof import("./visits");
  let post: typeof import("@/app/api/visit/route").POST;
  const now = Date.now();
  const ago = (min: number) => new Date(now - min * 60_000);

  beforeAll(async () => {
    process.env.DATABASE_URL = URL_;
    process.env.ADMIN_TOKEN = "admin-token-for-tests";
    pool = new (await import("pg")).default.Pool({ connectionString: URL_ });
    await pool.query("truncate visit_event, visit_salt");
    db = (await import("./db/client")).getDb()!;
    v = await import("./visits");
    post = (await import("@/app/api/visit/route")).POST;
  });
  afterAll(async () => {
    await pool?.query("truncate visit_event, visit_salt");
    await pool?.end();
  });

  const hit = (headers: Record<string, string>, body: unknown) =>
    post(new Request("http://localhost/api/visit", { method: "POST", headers: { "user-agent": UA.iphone, "x-forwarded-for": "10.0.0.9", ...headers }, body: JSON.stringify(body) }));
  const count = async () => Number((await pool.query("select count(*) from visit_event")).rows[0].count);

  it("the route counts visitors, not robots, the admin or other sites", async () => {
    const home = { kind: "view", path: "/" };
    expect((await hit({ "user-agent": "Googlebot/2.1" }, home)).status).toBe(204);
    expect((await hit({ cookie: "x=1; daygem_admin=admin-token-for-tests" }, home)).status).toBe(204);
    expect((await hit({ "sec-fetch-site": "cross-site" }, home)).status).toBe(403);
    expect((await hit({}, { kind: "start", path: "/" })).status).toBe(400);
    expect((await hit({}, { kind: "view", path: "/play/nope" })).status).toBe(400);
    expect(await count()).toBe(0);
    expect((await hit({ "sec-fetch-site": "same-origin" }, home)).status).toBe(204);
    expect(await count()).toBe(1);
    const row = JSON.stringify((await pool.query("select * from visit_event")).rows);
    expect(row).not.toContain("10.0.0.9");
    expect(row).not.toContain("iPhone");
    await pool.query("truncate visit_event");
  });

  it("adds up devices, visits, games and where people leave", async () => {
    const phone = { ip: "10.0.0.1", ua: UA.iphone };
    const pc = { ip: "10.0.0.1", ua: UA.windows };
    const other = { ip: "10.0.0.2", ua: UA.iphone };
    const ev = async (who: typeof phone, min: number, kind: string, path: string, from?: string) => expect(await v.recordVisit(db, who, { kind, path, from }, ago(min))).toEqual({ ok: true });
    // Phone: plays Hue to the end; 2 hours later a second visit that stops mid-game.
    await ev(phone, 400, "view", "/", "www.tiktok.com");
    await ev(phone, 399, "view", "/play/hue");
    await ev(phone, 398, "start", "/play/hue");
    await ev(phone, 396, "finish", "/play/hue");
    await ev(phone, 270, "view", "/play/hue");
    await ev(phone, 269, "start", "/play/hue");
    // Computer: opens a game, never presses Play. Another phone: home only. A third visit is still going on.
    await ev(pc, 200, "view", "/");
    await ev(pc, 199, "view", "/play/hue");
    await ev(other, 200, "view", "/");
    await ev(other, 5, "view", "/explore");

    // Three days, so it holds when the test runs just after midnight. Then the salt (and visitor) may change.
    const d = await v.visitData(db, 3);
    const p = d.devices.find((x) => x.device === "phone")!;
    expect(p).toMatchObject({ visits: 4, opened: 2, started: 2, finished: 1, bounced: 2 });
    expect(p.visitors).toBeGreaterThanOrEqual(2);
    expect(d.devices.find((x) => x.device === "computer")).toMatchObject({ visitors: 1, visits: 1, opened: 1, started: 0, finished: 0, bounced: 0 });
    expect(d.games).toEqual([{ gameId: "hue", opened: 3, phone: 2, computer: 1, started: 2, finished: 1, left: 2 }]);
    expect(Object.fromEntries(d.exits.map((e) => [e.place, e.total]))).toEqual({ results: 1, "mid-game": 1, "game-start": 1, home: 1 });
    expect(d.sources).toEqual([
      { source: "direct", visits: 4, phone: 3, started: 1 },
      { source: "TikTok", visits: 1, phone: 1, started: 1 },
    ]);
    expect(d.days).toHaveLength(14);
    expect(d.days.reduce((n, x) => n + x.computer, 0)).toBe(1);
  });

  it("throws yesterday's salt away, so nobody can be followed between days", async () => {
    await pool.query("truncate visit_event, visit_salt");
    const who = { ip: "10.0.0.3", ua: UA.pixel };
    await v.recordVisit(db, who, { kind: "view", path: "/" }, new Date("2027-03-01T12:00:00Z"));
    await v.recordVisit(db, who, { kind: "view", path: "/" }, new Date("2027-03-02T12:00:00Z"));
    expect((await pool.query("select day from visit_salt")).rows).toEqual([{ day: "2027-03-02" }]);
    expect((await pool.query("select distinct visitor from visit_event")).rows).toHaveLength(2);
  });
});
