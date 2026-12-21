import { expect, test } from "@playwright/test";
import { dateKeyOf, puzzleNumberFor } from "../../src/platform/daily";
import { gamesForPuzzle } from "../../src/platform/schedule";

/*
 * Stage 1: daily attempts reach the server. Runs only against a build with a database
 * (GET /api/health says server: true); otherwise it skips, so CI without Postgres stays green.
 */
test("a daily game creates a guest account and a counted attempt on the server", async ({ page, request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok() || !(await health.json()).server, "built without a database");

  await page.goto("/daily");
  await page.locator('a[href*="?mode=daily"]').first().waitFor();
  const hrefs = await page.locator('a[href*="?mode=daily"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")!));
  const hue = hrefs.find((h) => h.startsWith("/play/hue"));
  test.skip(!hue, "Hue isn't in today's set");

  const started = page.waitForResponse((r) => r.url().endsWith("/api/attempts") && r.request().method() === "POST");
  await page.goto(hue!);
  await page.getByRole("button", { name: "Play daily challenge" }).click();
  const start = await started;
  expect(start.status()).toBe(201);
  expect((await start.json()).status).toBe("started");

  for (let r = 1; r <= 5; r++) {
    await page.getByRole("button", { name: "Lock in" }).waitFor({ timeout: 8000 });
    await page.getByRole("slider", { name: "Hue" }).fill("200");
    await page.getByRole("button", { name: "Lock in" }).click();
    const finishing = r === 5 ? page.waitForResponse((res) => /\/api\/attempts\/[^/]+\/finish$/.test(res.url())) : null;
    await page.getByRole("button", { name: r === 5 ? /See results/ : /Next colour/ }).click();
    if (finishing) expect((await finishing).status()).toBe(200);
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
  await expect(page.getByTestId("live-rank")).toContainText(/\d+(st|nd|rd|th) place/);

  // The day's shared puzzle is one attempt: asking for it again returns the same one, now counted.
  const again = await page.request.post("/api/attempts", { data: start.request().postDataJSON() });
  expect(again.status()).toBe(200);
  expect(await again.json()).toMatchObject({ id: (await start.json()).id, status: "counted", created: false });

  // Playing again is a new run of its own, on a fresh puzzle, that also counts for today's board.
  const replay = page.waitForResponse((r) => r.url().endsWith("/api/attempts") && r.request().method() === "POST");
  await page.goto(hue!);
  await page.getByRole("button", { name: "Play again" }).click();
  const second = await replay;
  expect(second.status()).toBe(201);
  expect(second.request().postDataJSON()).toMatchObject({ mode: "practice", gameId: "hue" });
});

test("the leaderboards page shows the live boards", async ({ page, request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok() || !(await health.json()).server, "built without a database");
  await page.goto("/leaderboards");
  await expect(page.getByTestId("board-summary")).toBeVisible();
  await page.getByRole("button", { name: "Yesterday" }).click();
  await expect(page.getByTestId("board-summary")).toBeVisible();
  await page.goto("/leaderboards?board=weekly");
  await expect(page.getByTestId("board-summary")).toBeVisible();
});

test("a counted daily shows on the real boards, with the player's chosen name", async ({ page, request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok() || !(await health.json()).server, "built without a database");

  // A guest session comes with the leaderboards page; then one daily run straight through the API.
  await page.goto("/leaderboards?board=games");
  await expect(page.getByTestId("board-summary")).toBeVisible();
  const puzzle = puzzleNumberFor(dateKeyOf(new Date()));
  const gameId = gamesForPuzzle(puzzle)[0]!;
  const tzOffset = await page.evaluate(() => -new Date().getTimezoneOffset());
  const start = await page.request.post("/api/attempts", { data: { gameId, puzzle, tzOffset } });
  expect(start.status()).toBe(201);
  const { id } = await start.json();
  const fin = await page.request.post(`/api/attempts/${id}/finish`, { data: { score: 4321, durationMs: 2000, rounds: [] } });
  expect((await fin.json()).status).toBe("counted");

  await page.reload();
  await expect(page.getByTestId("board-you")).toContainText("4,321");
  await page.getByTestId("board-name").fill("Tester");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("board-you")).toContainText("Tester");
  await page.locator('a[href="/leaderboards?board=daily"]').click();
  await expect(page.getByTestId("board-you")).toContainText("Tester");
});

test("profile: save-your-progress card with the age question, data download and delete", async ({ page, request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok() || !(await health.json()).server, "built without a database");

  await page.goto("/profile");
  const card = page.getByTestId("account-guest");
  await expect(card).toBeVisible();
  const me = await (await page.request.get("/api/me")).json();
  if (me.providers.email || me.providers.google) {
    await card.getByTestId("age-no").click();
    await expect(card.getByTestId("age-under")).toBeVisible();
    await page.reload();
    await card.getByTestId("age-yes").click();
    await expect(card.getByTestId(me.providers.email ? "email" : "google")).toBeVisible();
  }

  const exp = await page.request.get("/api/me/export");
  expect(exp.status()).toBe(200);
  expect((await exp.json()).account.guest).toBe(true);

  await card.getByTestId("delete-account").click();
  await card.getByTestId("delete-account").click();
  await expect(page.getByText(/Deleted\. Everything about you is gone/)).toBeVisible();
});

test("privacy page", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy", level: 1 })).toBeVisible();
});

test("signing in to the admin page adds an Admin shortcut to the header", async ({ page }) => {
  const key = process.env.E2E_ADMIN_TOKEN;
  test.skip(!key, "set E2E_ADMIN_TOKEN to the server's ADMIN_TOKEN");
  await page.goto("/");
  await expect(page.getByTestId("admin-chip")).toHaveCount(0);
  await page.goto("/admin");
  await page.getByLabel("Admin key").fill(key!);
  await page.getByRole("button", { name: "Open" }).click();
  await expect(page.getByRole("heading", { name: "Player names" })).toBeVisible();
  await page.goto("/leaderboards");
  await page.getByTestId("admin-chip").click();
  await expect(page).toHaveURL(/\/admin/);
});

test("leagues: a counted daily places you in a live group with practice rivals in the empty places", async ({ page, request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok() || !(await health.json()).server, "built without a database");
  await page.goto("/leagues");
  await expect(page.getByTestId("league-live-note")).toContainText("You'll join a group");
  const puzzle = puzzleNumberFor(dateKeyOf(new Date()));
  const gameId = gamesForPuzzle(puzzle)[0]!;
  const tzOffset = await page.evaluate(() => -new Date().getTimezoneOffset());
  const start = await page.request.post("/api/attempts", { data: { gameId, puzzle, tzOffset } });
  const { id } = await start.json();
  await page.request.post(`/api/attempts/${id}/finish`, { data: { score: 1500, durationMs: 2000, rounds: [] } });
  await page.reload();
  await expect(page.getByTestId("league-live-note")).toContainText(/\d+ real players? in your group/);
  await expect(page.getByTestId("group-table").getByRole("row")).toHaveCount(26);
  await expect(page.getByTestId("league-you")).toBeVisible();
  await expect(page.getByTestId("rival-of-week")).toContainText("Rival of the week");
});
