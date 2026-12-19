import { expect, test } from "@playwright/test";

/** The Games, League, Ranks and You tabs on a phone: everything fits the screen's width. */

const fits = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("phone: Games starts with the best picks on big cards", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout");
  await page.goto("/explore");
  const picks = page.getByTestId("explore-picks");
  await expect(picks).toBeVisible();
  await expect(picks.getByRole("link")).toHaveCount(8);
  // Only the four strongest categories, plus Freehand.
  await expect(picks.getByRole("link", { name: /Outline/ })).toHaveAttribute("href", "/play/outline?mode=practice");
  await expect(picks.getByRole("link", { name: /Freehand/ })).toBeVisible();
  expect(await fits(page)).toBe(true);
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

test("the home library row shows the eight chosen games", async ({ page, isMobile }) => {
  test.skip(isMobile, "the library row is the wide layout");
  await page.goto("/");
  const row = page.locator("section", { has: page.getByRole("heading", { name: "Play anything, any time" }) });
  for (const title of ["Outline", "Pop", "Afterimage", "Tint", "Shape Rush", "Freehand", "Odd Tile", "Warmer"]) await expect(row.getByRole("heading", { name: title, exact: true })).toBeVisible();
  for (const title of ["Thread", "Quartets", "Crowns", "Stack"]) await expect(row.getByRole("heading", { name: title, exact: true })).toHaveCount(0);
});
