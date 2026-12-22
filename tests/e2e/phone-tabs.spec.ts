import { expect, test } from "@playwright/test";

/** Games and the pages under You (Profile, League, Ranks): everything fits the screen's width. */

const fits = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("Games starts with a Trending shelf of posters (the best picks until there are plays)", async ({ page }) => {
  await page.goto("/explore");
  const picks = page.getByTestId("explore-trending");
  await expect(picks).toBeVisible();
  await expect(picks.locator("a[href^='/play/']")).toHaveCount(12);
  await expect(picks.getByRole("link", { name: "See all" })).toHaveAttribute("href", "/explore?category=trending");
  // With no play counts yet: the four strongest categories, plus Freehand.
  await expect(picks.locator('a[href="/play/outline?mode=practice"]')).toBeVisible();
  await expect(picks.locator('a[href="/play/freehand?mode=practice"]')).toHaveCount(1);
  expect(await fits(page)).toBe(true);
});

test("You has a switch between Profile, League and Ranks", async ({ page }) => {
  await page.goto("/profile");
  const tabs = page.getByTestId("you-tabs");
  await expect(tabs.getByRole("link", { name: "Profile" })).toHaveAttribute("aria-current", "page");
  await tabs.getByRole("link", { name: "League" }).click();
  await expect(page).toHaveURL(/\/leagues$/);
  await expect(page.getByTestId("you-tabs").getByRole("link", { name: "League" })).toHaveAttribute("aria-current", "page");
  await page.getByTestId("you-tabs").getByRole("link", { name: "Ranks" }).click();
  await expect(page).toHaveURL(/\/leaderboards$/);
});

test("phone: the league table fits without sideways scrolling and shows today and the total", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout");
  await page.goto("/leagues");
  const table = page.getByTestId("group-table");
  await expect(table).toBeVisible();
  expect(await table.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  const you = page.getByTestId("league-you");
  await you.scrollIntoViewIfNeeded();
  const box = (await you.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  // One day column is left (today's) next to the total.
  await expect(you.locator('[role="cell"]:visible')).toHaveCount(4);
  expect(await fits(page)).toBe(true);
});

test("phone: Ranks and You fit the screen", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout");
  for (const path of ["/leaderboards", "/leaderboards?board=games", "/profile"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await fits(page), path).toBe(true);
  }
});

test("phone: You opens on a player card, with shelves to swipe instead of a long column", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout");
  await page.goto("/");
  await page.evaluate(() => {
    const rounds = Array.from({ length: 5 }, () => ({ quality: 0.8, points: 100 }));
    const run = (gameId: string, score: number) => ({ gameId, mode: "practice", seed: gameId + score, score, rounds, durationMs: 40000, finishedAt: new Date().toISOString() });
    localStorage.setItem("ff:v1:results", JSON.stringify([run("outline", 4000), run("outline", 4304), run("pop", 700), run("pop", 900)]));
  });
  await page.goto("/profile");
  const hero = page.getByTestId("you-hero");
  await expect(hero).toBeVisible();
  await expect(hero).toContainText("Games");
  await expect(hero.locator("dd").nth(2)).toHaveText("4");
  // Strengths are bars per played category, not the wide radar.
  const strengths = page.getByTestId("strengths");
  await expect(strengths.getByRole("link", { name: /Geography/ })).toBeVisible();
  await expect(strengths).toContainText("Strongest");
  // The achievements sit on a sideways shelf, so the season card stays short.
  const season = page.getByTestId("season");
  expect((await season.boundingBox())!.height).toBeLessThan(420);
  // The odds are folded away until asked for.
  const odds = page.getByRole("button", { name: /odds/ });
  await expect(page.getByText("Same stone for everyone on a day")).toBeHidden();
  await odds.click();
  await expect(page.getByText("Same stone for everyone on a day")).toBeVisible();
  // Personal records use a thousands separator.
  await expect(page.getByRole("link", { name: /Outline/ }).last()).toContainText("4,304");
  expect(await fits(page)).toBe(true);
});

test("You: a gem opens up close, and the player card can be shared as a picture", async ({ page }) => {
  await page.goto("/profile");
  await page.getByTestId("gem-kind-emerald").click();
  const viewer = page.getByTestId("gem-viewer");
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole("heading", { name: "Undiscovered" })).toBeVisible();
  await expect(viewer).toContainText(/about 1 day in \d+/i);
  await viewer.getByRole("button", { name: "Next kind" }).click();
  await expect(viewer).toHaveAttribute("data-gem", "sapphire");
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);

  await page.getByTestId("share-player-card").click();
  const sheet = page.getByTestId("share-sheet");
  await expect(sheet.getByRole("heading", { name: "Share your player card" })).toBeVisible();
  await expect(sheet.getByTestId("share-image")).toBeVisible();
  await expect(sheet.getByTestId("share-text")).toContainText("Daygem player card");
});
