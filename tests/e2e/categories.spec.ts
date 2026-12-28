import { expect, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;

test("Games lists every category as a chip, and a chip filters the wall", async ({ page }) => {
  await page.goto("/explore");
  const nav = page.getByRole("navigation", { name: "Categories" });
  await expect(nav.locator('a[href^="/explore?category="]:not([data-testid])')).toHaveCount(13);
  await nav.getByRole("link", { name: /Strategy/ }).click();
  await expect(page).toHaveURL(/category=strategy$/);
  await expect(page.getByTestId("games-wall").locator("a[data-live]").first()).toBeVisible();
  // No sideways scrolling: the chips scroll inside their own row.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("Games search narrows the wall by name", async ({ page }) => {
  await page.goto("/explore");
  await page.getByTestId("games-search").fill("outl");
  const cards = page.getByTestId("games-wall").locator("a[data-live]");
  // A name that matches comes first; descriptions that mention it follow.
  await expect(cards.first()).toHaveAttribute("href", "/play/outline?mode=practice");
  expect(await cards.count()).toBeLessThan(10);
  await page.getByTestId("games-search").fill("zzzz");
  await expect(page.getByText('No game matches "zzzz".')).toBeVisible();
});

test("Explore lights the chosen category up where it stands: nothing in the row moves", async ({ page }) => {
  await page.goto("/explore");
  const nav = page.getByRole("navigation", { name: "Categories" });
  const order = await nav.locator("a").allTextContents();
  const at = order.findIndex((t) => t.startsWith("Strategy"));
  expect(at).toBeGreaterThan(2);
  await nav.getByRole("link", { name: /^Strategy/ }).click();
  await expect(page).toHaveURL(/category=strategy/);
  const chosen = nav.locator("a").nth(at);
  await expect(chosen).toContainText("Strategy");
  await expect(chosen).toHaveAttribute("aria-current", "page");
  // The gold ring is on, and only on the chosen one.
  const light = (i: number) => nav.locator("a").nth(i).evaluate((el) => getComputedStyle(el, "::before").opacity);
  await expect.poll(() => light(at)).toBe("1");
  expect(await light(at - 1)).toBe("0");
  // Every tile has its picture, and a tap draws no blue box over it.
  const pics = nav.locator("a img");
  expect(await pics.count()).toBe(await nav.locator("a").count());
  expect(await pics.evaluateAll((els) => els.every((e) => (e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth > 0))).toBe(true);
  expect(await chosen.evaluate((el) => getComputedStyle(el).getPropertyValue("-webkit-tap-highlight-color"))).toBe("rgba(0, 0, 0, 0)");
  // The backdrop takes the category's light, and lets go of it on Trending.
  await expect(page.locator("[data-light=strategy][data-on]")).toHaveCount(1);
  await page.getByTestId("chip-trending").click();
  await expect(page.locator("[data-light][data-on]")).toHaveCount(0);
  await nav.getByRole("link", { name: /^Strategy/ }).click();
  await expect(page.locator("[data-light=strategy][data-on]")).toHaveCount(1);
  // No "New" chip in the row, and no "New" label on any cover.
  await expect(page.getByTestId("games-wall").getByText("New", { exact: true })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: /^New/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "About Strategy" })).toBeVisible();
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

test("a game's start screen wears its category's tag and picture", async ({ page }) => {
  await page.goto("/play/echo?mode=practice");
  const tag = page.getByTestId("intro-category");
  await expect(tag).toContainText("Memory");
  await expect(tag.locator("img")).toHaveJSProperty("complete", true);
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeInViewport({ ratio: 1 });
});
