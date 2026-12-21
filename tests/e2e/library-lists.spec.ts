import { expect, test } from "@playwright/test";

/** Explore's lists: Trending, Favorites, Continue playing, and most played first inside a category. */

const seed = (page: import("@playwright/test").Page, data: { results?: { gameId: string; finishedAt: string }[]; counts?: Record<string, number>; trend?: Record<string, number> }) =>
  page.addInitScript((d) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    if (d.results) localStorage.setItem("ff:v1:results", JSON.stringify(d.results.map((r) => ({ mode: "practice", seed: "x", score: 500, rounds: [], durationMs: 30000, ...r }))));
    if (d.counts) localStorage.setItem("daygem:popular", JSON.stringify({ at: Date.now(), counts: d.counts, trend: d.trend ?? d.counts }));
  }, data);

test("a category lists its most played games first", async ({ page }) => {
  // Echo is the first memory game in the library; give two later ones more plays.
  await seed(page, { counts: { pairs: 9, retrace: 4 } });
  await page.goto("/categories/memory");
  const cards = page.locator("a[href^='/play/'][data-live]");
  await expect(cards.nth(0)).toHaveAttribute("href", "/play/pairs?mode=practice");
  await expect(cards.nth(1)).toHaveAttribute("href", "/play/retrace?mode=practice");
  await page.goto("/explore?category=memory");
  await expect(page.locator("a[href^='/play/'][data-live]").first()).toHaveAttribute("href", "/play/pairs?mode=practice");
});

test("Trending lists the games played most lately, then the picks", async ({ page }) => {
  await seed(page, { counts: { fourup: 3, whack: 5 }, trend: { fourup: 2.5, whack: 1.2 } });
  await page.goto("/explore");
  await page.getByTestId("chip-trending").click();
  await expect(page).toHaveURL(/category=trending/);
  await expect(page.getByTestId("explore-trending-lead")).toBeVisible();
  const cards = page.locator("a[href^='/play/'][data-live]");
  await expect(cards).toHaveCount(20);
  await expect(cards.nth(0)).toHaveAttribute("href", "/play/fourup?mode=practice");
  await expect(cards.nth(1)).toHaveAttribute("href", "/play/whack?mode=practice");
  await expect(cards.nth(2)).toHaveAttribute("href", "/play/outline?mode=practice");
});

test("hearting a game puts it in Favorites, and un-hearting takes it out", async ({ page, isMobile }) => {
  await page.goto("/explore?category=geography");
  await expect(page.getByTestId("chip-favorites")).toHaveCount(0);
  const heart = page.getByTestId("fav-outline").first();
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("chip-favorites")).toContainText("1");
  await page.getByTestId("chip-favorites").click();
  await expect(page).toHaveURL(/category=favorites/);
  await expect(page.locator("a[href^='/play/'][data-live]")).toHaveCount(1);
  // It shows on the library's front page too.
  await page.goto("/explore");
  await expect(page.getByTestId(isMobile ? "explore-favorites" : "explore-favorites-row")).toContainText("Outline");
  // The intro has the heart too, and it's the same favourite.
  await page.goto("/play/outline?mode=practice");
  const intro = page.getByTestId("fav-outline");
  await expect(intro).toHaveAttribute("aria-pressed", "true");
  await intro.click();
  await page.goto("/explore?category=favorites");
  await expect(page.getByText("No favorites yet")).toBeVisible();
});

test("Continue playing shows the games played on this device, latest first", async ({ page, isMobile }) => {
  const t = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  await seed(page, { results: [{ gameId: "echo", finishedAt: t(5) }, { gameId: "flags", finishedAt: t(1) }, { gameId: "echo", finishedAt: t(9) }] });
  await page.goto("/explore");
  const shelf = page.getByTestId(isMobile ? "explore-recent" : "explore-recent-row");
  await expect(shelf).toBeVisible();
  const links = shelf.locator("a[href^='/play/']");
  await expect(links).toHaveCount(2);
  await expect(links.nth(0)).toHaveAttribute("href", "/play/flags?mode=practice");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
