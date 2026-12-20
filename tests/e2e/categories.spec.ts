import { expect, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;

test("desktop sidebar lists every category with its game count", async ({ page, isMobile }) => {
  test.skip(isMobile, "The sidebar is desktop only; phones get chips.");
  await page.goto("/");
  const side = page.getByRole("navigation", { name: "Browse by category" });
  await expect(side.locator("a")).toHaveCount(13);
  await side.getByRole("link", { name: /Strategy/ }).click();
  await expect(page).toHaveURL(/\/categories\/strategy$/);
  await expect(side.getByRole("link", { name: /Strategy/ })).toHaveAttribute("aria-current", "page");
});

test("phone home has a Free play grid with every category", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Phones only; desktop has the sidebar.");
  await page.goto("/");
  const grid = page.getByTestId("free-play");
  await grid.scrollIntoViewIfNeeded();
  await expect(grid.locator('a[href^="/categories/"]')).toHaveCount(13);
  await expect(grid.getByRole("button", { name: /Surprise me/ })).toBeVisible();
  if (SHOTS) await grid.screenshot({ path: `${SHOTS}/home-free-play-mobile.png` });
  await grid.getByRole("link", { name: /Strategy/ }).click();
  await expect(page).toHaveURL(/\/categories\/strategy$/);
  await expect(page.getByRole("heading", { level: 1, name: "Strategy" })).toBeVisible();
});

test("Explore puts the chosen category first and makes it glow", async ({ page }) => {
  await page.goto("/explore?category=strategy");
  const nav = page.getByRole("navigation", { name: "Categories" });
  const first = nav.locator("a").first();
  await expect(first).toContainText("Strategy");
  await expect(first).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: /Open the Strategy page/ })).toBeVisible();
});

test("a category page has a hero, its games and the other categories", async ({ page, isMobile }) => {
  await page.goto("/categories/words");
  await expect(page.getByTestId("category-hero")).toContainText("Letters, links and the right spelling.");
  await page.waitForTimeout(900);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/category-words-${isMobile ? "mobile" : "desktop"}.png`, fullPage: true });
  const cards = page.locator("a[data-live]");
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThanOrEqual(5);
  await page.getByRole("link", { name: /Start with/ }).click();
  await expect(page).toHaveURL(/\/play\//);
});

test("volume menu remembers its level and shows in games", async ({ page }) => {
  await page.goto("/play/capitals?mode=practice");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const t = page.getByTestId("game-sound-toggle");
  await expect(t).toHaveAttribute("aria-pressed", "true");
  await t.click();
  await page.getByTestId("game-sound-toggle-menu").getByRole("menuitemradio", { name: /Low/ }).click();
  await expect(t).toHaveAttribute("data-level", "low");
  expect(await page.evaluate(() => localStorage.getItem("daygem:volume"))).toBe("low");
  await t.click();
  await page.getByRole("menuitemradio", { name: /Off/ }).click();
  await expect(t).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate(() => localStorage.getItem("daygem:sound"))).toBe("off");
  await page.reload();
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("sound-toggle")).toHaveAttribute("data-level", "off");
});
