import { expect, test } from "@playwright/test";

/** Explore's lists: Trending (the list it opens on), Recently played, Favorites, and most played first inside a category. */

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

test("Games opens on Trending: every game, the most played lately first, then the picks", async ({ page }) => {
  await seed(page, { counts: { fourup: 3, whack: 5 }, trend: { fourup: 2.5, whack: 1.2 } });
  await page.goto("/explore");
  // No "All" chip: Trending is the whole library, and it is the chosen one from the start.
  const nav = page.getByRole("navigation", { name: "Categories" });
  await expect(nav.getByRole("link", { name: /^All/ })).toHaveCount(0);
  await expect(page.getByTestId("chip-trending")).toHaveAttribute("aria-current", "page");
  // Nobody has played here yet, so there is no Recently played chip.
  await expect(page.getByTestId("chip-recent")).toHaveCount(0);
  const cards = page.getByTestId("games-wall").first().locator("a[href^='/play/'][data-live]");
  expect(await cards.count()).toBeGreaterThan(150);
  await expect(cards.nth(0)).toHaveAttribute("href", "/play/fourup?mode=practice");
  await expect(cards.nth(1)).toHaveAttribute("href", "/play/whack?mode=practice");
  await expect(cards.nth(2)).toHaveAttribute("href", "/play/outline?mode=practice");
});

test("hearting a game puts it in Favorites, and un-hearting takes it out", async ({ page }) => {
  await page.goto("/explore?category=geography");
  await expect(page.getByTestId("chip-favorites")).toHaveCount(0);
  const heart = page.getByTestId("fav-outline").first();
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("chip-favorites")).toContainText("1");
  await page.getByTestId("chip-favorites").click();
  await expect(page).toHaveURL(/category=favorites/);
  await expect(page.locator("a[href^='/play/'][data-live]")).toHaveCount(1);
  // The intro has the heart too, and it's the same favourite.
  await page.goto("/play/outline?mode=practice");
  const intro = page.getByTestId("fav-outline");
  await expect(intro).toHaveAttribute("aria-pressed", "true");
  await intro.click();
  await page.goto("/explore?category=favorites");
  await expect(page.getByText("No favorites yet")).toBeVisible();
});

test("Recently played lists the games played on this device, latest first", async ({ page, isMobile }) => {
  const t = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  await seed(page, { results: [{ gameId: "echo", finishedAt: t(5) }, { gameId: "flags", finishedAt: t(1) }, { gameId: "echo", finishedAt: t(9) }] });
  await page.goto("/explore");
  // It is the first chip, before Trending, for someone who has played.
  const nav = page.getByRole("navigation", { name: "Categories" });
  await expect(nav.locator("a").first()).toHaveAttribute("data-testid", "chip-recent");
  if (isMobile) {
    // Phones: every chip is on screen at once, nothing to swipe sideways or drag.
    const box = await nav.evaluate((el) => ({ w: el.scrollWidth - el.clientWidth, h: el.scrollHeight - el.clientHeight }));
    expect(box.w).toBeLessThanOrEqual(1);
    expect(box.h).toBeLessThanOrEqual(1);
    for (const a of await nav.locator("a").all()) await expect(a).toBeInViewport();
  }
  await page.getByTestId("chip-recent").click();
  await expect(page).toHaveURL(/category=recent/);
  const links = page.getByTestId("games-wall").locator("a[href^='/play/']");
  await expect(links).toHaveCount(2);
  await expect(links.nth(0)).toHaveAttribute("href", "/play/flags?mode=practice");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
