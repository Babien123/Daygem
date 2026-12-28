import { expect, test } from "@playwright/test";
import { goToASimpleDailyDay, playSimpleDaily } from "./simple-daily";

test("home shows today's Daily Set with a playable challenge", async ({ page }) => {
  await page.goto("/");
  const home = page.getByTestId("today-hero");
  await expect(home.getByRole("heading", { level: 1 })).toBeVisible();
  // Today's three are the first posters, and the one in focus is a playable daily link.
  await expect(home.getByRole("group", { name: "Games" }).locator('a[href*="?mode=daily"]')).toHaveCount(3);
  const first = home.locator('a[data-focus][href*="?mode=daily"]');
  await expect(first).toBeVisible();
  await expect(first).toHaveAccessibleName(/^Play /);
  await expect(page.getByTestId("home-play")).toHaveAttribute("href", (await first.getAttribute("href"))!);
});

test("a game that isn't in today's set can't be played as a daily", async ({ page }) => {
  await page.goto("/daily");
  await expect(page.locator('a[href*="?mode=daily"]').first()).toBeVisible();
  const today = await page.locator('a[href*="?mode=daily"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")!.split("/")[2]!.split("?")[0]));
  const other = ["landmass", "warmer", "truescale", "outline"].find((id) => !today.includes(id))!;
  await page.goto(`/play/${other}?mode=daily`);
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
});

test("a full daily run is scored and saved, and can be played again for a better score", async ({ page }) => {
  const { game } = await goToASimpleDailyDay(page);
  await playSimpleDaily(page, game);

  const score = page.getByTestId("final-score");
  await expect(score).toBeVisible({ timeout: 10_000 });
  const value = Number(await score.getAttribute("data-score"));
  // The count-up lands on the real score.
  await expect(score.locator(".num")).toHaveText(value.toLocaleString("en-US"), { timeout: 10_000 });
  expect(Number.isFinite(value)).toBe(true);

  // Home reflects the result: one shard of today's gem. So does the daily page.
  await page.getByRole("link", { name: "Back to today" }).first().click();
  await expect(page.getByTestId("home-gem")).toContainText("1 of 3 pieces");
  await page.goto("/daily");
  await expect(page.getByText("Done").first()).toBeVisible();
  await expect(page.getByRole("table", { name: "Today's results" })).toContainText(value.toLocaleString("en-US"));

  // It can be played again: the best run is the day's result.
  await page.goto(`/play/${game}?mode=daily`);
  await expect(page.getByTestId("best-today")).toContainText(value.toLocaleString("en-US"));
  await playSimpleDaily(page, game, { again: true });
  const second = Number(await page.getByTestId("final-score").getAttribute("data-score"));
  const saved = await page.evaluate((id) => (JSON.parse(localStorage.getItem("ff:v1:results")!) as { gameId: string; mode: string; score: number }[]).filter((r) => r.gameId === id), game);
  expect(saved).toHaveLength(2);
  expect(saved.filter((r) => r.mode === "daily").map((r) => r.score)).toEqual([Math.max(value, second)]);
  // A better run than the first turns the page gold; one that isn't leaves it alone.
  await expect(page.getByTestId("record-light")).toHaveCount(second > value ? 1 : 0);
  // From the results, the next run starts straight away.
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(page.getByTestId("round")).toHaveText(/^1 \//, { timeout: 10_000 });
});

test("explore-only games can't be played as a daily", async ({ page }) => {
  await page.goto("/play/headcount?mode=daily");
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
});

test("every section page renders without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  for (const path of ["/", "/daily", "/explore", "/explore?category=geography", "/leaderboards", "/leaderboards?board=weekly", "/leagues", "/profile"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("unknown and in-development games 404", async ({ page }) => {
  expect((await page.goto("/play/nope"))?.status()).toBe(404);
});
