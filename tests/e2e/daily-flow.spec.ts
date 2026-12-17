import { expect, test } from "@playwright/test";

test("home shows today's Daily Set with a playable challenge", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /^(Today's three|\w+ day|Today's set is done\.)$/ })).toBeVisible();
  await expect(page.getByText(/Daily Set No\. \d+/)).toBeVisible();
  await expect(page.getByRole("link", { name: /(Landmass|Warmer|True Scale|Outline).*Play/s }).first()).toBeVisible();
});

/** Moves the browser clock to the first day (from today) whose Daily Set includes Landmass. */
async function goToALandmassDay(page: import("@playwright/test").Page) {
  for (let d = 0; d < 40; d++) {
    const day = new Date();
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() + d);
    await page.clock.setFixedTime(day);
    await page.goto("/daily");
    const links = page.locator('a[href*="?mode=daily"]');
    await expect(links.first()).toBeVisible();
    if (await page.locator('a[href="/play/landmass?mode=daily"]').count()) return;
  }
  throw new Error("No Landmass day in the next 40 days");
}

test("a game that isn't in today's set can't be played as a daily", async ({ page }) => {
  await page.goto("/daily");
  await expect(page.locator('a[href*="?mode=daily"]').first()).toBeVisible();
  const today = await page.locator('a[href*="?mode=daily"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")!.split("/")[2]!.split("?")[0]));
  const other = ["landmass", "warmer", "truescale", "outline"].find((id) => !today.includes(id))!;
  await page.goto(`/play/${other}?mode=daily`);
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
});

test("a full daily Landmass run is scored, saved, and locked to one attempt", async ({ page }) => {
  await goToALandmassDay(page);
  await page.goto("/play/landmass?mode=daily");
  await page.getByRole("button", { name: "Play daily challenge" }).click();

  for (let r = 1; r <= 7; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await page.locator('button[data-tone="b"]').click();
    await page.getByRole("button", { name: r === 7 ? /See results/ : /Next/ }).click();
  }

  const score = page.getByTestId("final-score");
  await expect(score).toBeVisible({ timeout: 10_000 });
  const value = Number(await score.getAttribute("data-score"));
  // The count-up lands on the real score.
  await expect(score.locator(".num")).toHaveText(String(value), { timeout: 10_000 });
  expect(Number.isFinite(value)).toBe(true);

  // Daily page reflects the result.
  await page.getByRole("link", { name: "Back to today" }).click();
  await expect(page.getByText("Done").first()).toBeVisible();
  await expect(page.getByRole("table", { name: "Today's results" })).toContainText(value.toLocaleString("en-US"));

  // A second daily attempt is refused; practice is offered instead.
  await page.goto("/play/landmass?mode=daily");
  await expect(page.getByText(/You played today's Landmass/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Play again" })).toBeVisible();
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
