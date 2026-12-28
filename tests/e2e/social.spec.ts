import { expect, type Page, test } from "@playwright/test";
import { gamesForPuzzle } from "../../src/platform/schedule";
import { goToASimpleDailyDay, playSimpleDaily } from "./simple-daily";

/** Local puzzle number for a date (No. 1 = 15 Dec 2026). */
const puzzleOf = (d: Date) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 15)) / 86_400_000) + 1;

interface R {
  gameId: string;
  mode: "daily" | "practice" | "ghost";
  puzzle?: number;
  score: number;
  difficulty?: string;
  ghost?: { name: string; score: number; puzzle: number };
}
async function seed(page: Page, rs: R[]) {
  const full = rs.map((r, i) => ({ seed: `x${i}`, rounds: [{ quality: 0.9, points: r.score }, { quality: 0.5, points: 0 }], durationMs: 30_000, finishedAt: new Date(Date.now() - (rs.length - i) * 1000).toISOString(), ...r }));
  await page.addInitScript((data) => {
    if (!localStorage.getItem("ff:v1:results")) localStorage.setItem("ff:v1:results", data);
  }, JSON.stringify(full));
}
async function todaysGames(page: Page): Promise<string[]> {
  await page.goto("/daily");
  const links = page.locator('a[href*="?mode=daily"]');
  await expect(links.first()).toBeVisible();
  return links.evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("href")!.split("/")[2]!.split("?")[0]!))]);
}

test("difficulty picker changes the board, and dailies stay on Normal", async ({ page }) => {
  await page.goto("/play/blackout?mode=practice");
  const picker = page.getByTestId("difficulty");
  await expect(picker.getByRole("radio", { name: /Normal/ })).toHaveAttribute("aria-checked", "true");
  await picker.getByRole("radio", { name: /Hard/ }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByTestId("blackout-board")).toHaveAttribute("data-size", "5", { timeout: 5000 });
  await expect(page.getByText("Free play · Hard")).toBeVisible();
  await page.getByRole("button", { name: "Give up" }).click();
  // Remembered next time.
  await page.goto("/play/blackout?mode=practice");
  await expect(page.getByTestId("difficulty").getByRole("radio", { name: /Hard/ })).toHaveAttribute("aria-checked", "true");
  await page.goto("/play/blocks?mode=practice");
  await page.getByTestId("difficulty").getByRole("radio", { name: /Easy/ }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByTestId("blocks-stage")).toBeVisible();
  // No picker on a daily.
  const [first] = await todaysGames(page);
  await page.goto(`/play/${first}?mode=daily`);
  await expect(page.getByRole("button", { name: "Play daily challenge" })).toBeVisible();
  await expect(page.getByTestId("difficulty")).toHaveCount(0);
});

test("blocks is big on desktop with the keypad beside it", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop layout");
  await page.goto("/play/blocks?mode=practice");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const stack = page.getByTestId("blocks-stage").locator("svg");
  await expect(stack).toBeVisible();
  const box = (await stack.boundingBox())!;
  expect(box.width).toBeGreaterThan(400);
  const pad = (await page.getByRole("button", { name: "Submit" }).boundingBox())!;
  expect(pad.x).toBeGreaterThan(box.x + box.width - 10);
});

test("share today opens a picture card and spoiler-free text", async ({ page }) => {
  const games = await todaysGames(page);
  const p = puzzleOf(new Date());
  await page.evaluate(([g, pz]) => {
    localStorage.setItem("ff:v1:results", JSON.stringify([{ gameId: g, mode: "daily", seed: "x", puzzle: pz, score: 1234, rounds: [{ quality: 1, points: 1234 }, { quality: 0, points: 0 }], durationMs: 1000, finishedAt: new Date().toISOString() }]));
  }, [games[0]!, p] as const);
  await page.reload();
  await page.getByTestId("share-day").first().click();
  const sheet = page.getByTestId("share-sheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByTestId("share-image")).toBeVisible({ timeout: 5000 });
  const text = await sheet.getByTestId("share-text").textContent();
  expect(text).toContain(`Daygem No. ${p}`);
  expect(text).toContain("🟪⬛");
  expect(text).toContain("1,234");
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
});

test("a streak survives one missed day per week thanks to the freeze", async ({ page }) => {
  // Friday 18 Dec 2026 is puzzle 4. Played Tue + Wed, missed Thu, played today.
  await page.clock.setFixedTime(new Date(2026, 11, 18, 12, 0));
  await seed(page, [
    { gameId: "echo", mode: "daily", puzzle: 1, score: 100 },
    { gameId: "echo", mode: "daily", puzzle: 2, score: 100 },
    { gameId: "echo", mode: "daily", puzzle: 4, score: 100 },
  ]);
  await page.goto("/daily");
  const card = page.getByTestId("streak-card");
  await expect(card).toHaveAttribute("data-streak", "3");
  await expect(card.locator('[data-state="frozen"]')).toHaveCount(1);
  await expect(page.getByTestId("freeze-status")).toContainText("Freeze used on Thursday");
  await expect(page.getByTestId("header-streak")).toContainText("3");
});

test("while the fixed Daily Set is on, Sunday plays the fixed trio instead of a theme", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 20, 12, 0));
  await page.goto("/daily");
  await expect(page.locator('a[href*="?mode=daily"]').first()).toBeVisible();
  await expect(page.getByTestId("theme-banner")).toHaveCount(0);
  await expect(page.getByTestId("next-theme")).toHaveCount(0);
  const ids = await page.locator('a[href*="?mode=daily"]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("href")!.split("/")[2]!.split("?")[0]!))]);
  expect(ids).toEqual(["outline", "echo", "flinch"]);
  await page.goto("/play/flinch?mode=daily");
  await expect(page.getByRole("button", { name: "Play daily challenge" })).toBeVisible();
});

test("ghost duels race yesterday's best run", async ({ page }) => {
  await page.goto("/daily");
  const duel = page.locator('a[data-testid^="duel-"]').first();
  await expect(duel).toBeVisible();
  await duel.click();
  await expect(page.getByTestId("ghost-intro")).toContainText("Ghost duel");
  await page.getByRole("button", { name: "Start the duel" }).click();
  await expect(page.getByTestId("ghost-bar")).toBeVisible({ timeout: 5000 });
  await expect(page.getByText(/Ghost duel · No\./)).toBeVisible();
});

test("friend codes: add a friend and race them in a private league", async ({ browser }) => {
  const a = await browser.newContext();
  const pa = await a.newPage();
  await pa.goto("/leagues?tab=friends");
  await pa.getByTestId("name-input").fill("Alva");
  await pa.getByTestId("name-input").press("Enter");
  await expect(pa.getByTestId("my-code")).toHaveValue(/^FF1-/);
  const code = await pa.getByTestId("my-code").inputValue();
  await a.close();

  const b = await browser.newContext();
  const pb = await b.newPage();
  await pb.goto("/leagues?tab=friends");
  await pb.getByTestId("paste-code").fill(`Add me! ${code}`);
  await pb.getByTestId("add-friend").click();
  await expect(pb.getByTestId("friend-list")).toContainText("Alva");
  await pb.getByTestId("new-league").click();
  await pb.getByTestId("league-name").fill("Friday Club");
  await pb.getByTestId("create-league-btn").click();
  const league = pb.getByTestId("private-league");
  await expect(league).toContainText("Friday Club");
  await expect(league.getByRole("row")).toHaveCount(3); // header + you + Alva
  // Own code is refused.
  const mine = await pb.getByTestId("my-code").inputValue();
  await pb.getByTestId("paste-code").fill(mine);
  await pb.getByTestId("add-friend").click();
  await expect(pb.getByText("That's your own code")).toBeVisible();
  await b.close();
});

test("your group has 25 players and places you after you play", async ({ page, request }) => {
  // Local practice league only: with a server the real league needs a server-counted daily (server-sync.spec).
  const health = await request.get("/api/health").catch(() => null);
  test.skip(Boolean(health?.ok() && (await health.json()).server), "live leagues come from the server");
  const games = await todaysGames(page);
  const p = puzzleOf(new Date());
  await page.evaluate(([g, pz]) => {
    localStorage.setItem("ff:v1:results", JSON.stringify([{ gameId: g, mode: "daily", seed: "x", puzzle: pz, score: 999999, rounds: [{ quality: 1, points: 999999 }], durationMs: 1000, finishedAt: new Date().toISOString() }]));
  }, [games[0]!, p] as const);
  await page.goto("/leagues");
  await expect(page.getByTestId("group-table").getByRole("row")).toHaveCount(26);
  await expect(page.getByTestId("league-you")).toBeVisible();
  await expect(page.getByTestId("league-summary")).toContainText("Quartz league");
  await expect(page.getByTestId("league-summary")).toContainText("#");
  await expect(page.getByTestId("rival-of-week")).toContainText("Rival of the week");
});

test("a promotion last week gets its moment, once", async ({ page, request }) => {
  const health = await request.get("/api/health").catch(() => null);
  test.skip(Boolean(health?.ok() && (await health.json()).server), "live leagues come from the server");
  // Tuesday of the second week: last week (puzzles 1-6) is over and you won it.
  await page.clock.setFixedTime(new Date(2026, 11, 22, 12, 0));
  const rs: R[] = [];
  for (let p = 1; p <= 6; p++) for (const g of gamesForPuzzle(p)) rs.push({ gameId: g, mode: "daily", puzzle: p, score: 999999 });
  await seed(page, rs);
  await page.goto("/");
  const rise = page.getByTestId("league-rise");
  await expect(rise).toContainText("Topaz league");
  await expect(rise).toContainText("#1 in Quartz");
  // Share gives a story-shaped picture and a text, and closing it leaves the moment open.
  await rise.click({ position: { x: 20, y: 20 } });
  await page.getByTestId("league-rise-share").click();
  await expect(page.getByTestId("share-image")).toBeVisible({ timeout: 5000 });
  expect(await page.getByTestId("share-image").evaluate((im: HTMLImageElement) => [im.naturalWidth, im.naturalHeight])).toEqual([1080, 1920]);
  await expect(page.getByTestId("share-text")).toContainText("I just reached Topaz league");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("share-sheet")).toHaveCount(0);
  await expect(rise).toBeVisible();
  // Not closed yet: it is there on the League page too, with only one way on.
  await page.goto("/leagues");
  await expect(rise).toBeVisible();
  await expect(page.getByTestId("league-rise-close")).toHaveCount(0);
  await page.goto("/");
  await expect(rise).toBeVisible();
  // A tap skips to the end, and the button leads to your new group.
  await rise.click({ position: { x: 20, y: 20 } });
  await page.getByTestId("league-rise-group").click();
  await expect(page).toHaveURL(/\/leagues$/);
  await expect(rise).toHaveCount(0);
  await expect(page.getByTestId("league-summary")).toContainText("Topaz league");
  await page.goto("/");
  await expect(page.getByTestId("today-hero")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(rise).toHaveCount(0);
});

test("profile shows the season, achievements and a won duel", async ({ page }) => {
  const p = puzzleOf(new Date());
  await seed(page, [
    { gameId: "echo", mode: "daily", puzzle: p, score: 500 },
    { gameId: "echo", mode: "ghost", puzzle: p - 1, score: 900, ghost: { name: "Mika", score: 800, puzzle: p - 1 } },
  ]);
  await page.goto("/profile");
  await expect(page.getByTestId("season")).toContainText("Season");
  await expect(page.getByTestId("ach-first")).toHaveAttribute("data-done", "true");
  await expect(page.getByTestId("ach-ghost1")).toHaveAttribute("data-done", "true");
  await expect(page.getByText("Duel won")).toBeVisible();
  await page.getByTestId("profile-name").fill("Gus");
  await page.getByTestId("profile-name").press("Enter");
  await page.reload();
  await expect(page.getByTestId("profile-name")).toHaveValue("Gus");
});

test("category pages show your best score per game", async ({ page }) => {
  await seed(page, [{ gameId: "blackout", mode: "practice", score: 1777 }]);
  await page.goto("/categories/logic");
  await expect(page.getByTestId("best-blackout")).toContainText("1,777");
  await expect(page.getByTestId("category-progress")).toContainText(/1 of \d+ played/);
});

test("finishing a daily shows the streak and an achievement", async ({ page }) => {
  const { game } = await goToASimpleDailyDay(page);
  await playSimpleDaily(page, game);
  await expect(page.getByTestId("streak-note")).toContainText("1-day streak");
  await expect(page.getByTestId("unlocks")).toContainText("First steps");
  await page.getByTestId("share-button").click();
  await expect(page.getByTestId("share-image")).toBeVisible({ timeout: 5000 });
});
