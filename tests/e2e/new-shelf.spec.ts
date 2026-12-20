import { expect, test } from "@playwright/test";

/** The "New games" shelf on the home page: newest games first, untried first, tried ones tick up. */

test("home shows the newest games, and a played one leaves the front of the shelf", async ({ page, isMobile }) => {
  await page.goto("/");
  const shelf = page.getByTestId("new-shelf");
  await shelf.scrollIntoViewIfNeeded();
  await expect(shelf).toBeVisible();
  const first = isMobile ? shelf.locator("[data-testid^=new-tile-]").first() : shelf.getByRole("link", { name: /Play/ }).first();
  await expect(first).toBeVisible();
  const href = (await first.getAttribute("href"))!;
  expect(href).toMatch(/^\/play\/[a-z]+\?mode=practice$/);
  const id = href.split("/")[2]!.split("?")[0]!;

  // Pretend that game was played on this device.
  await page.evaluate((gameId) => {
    localStorage.setItem("ff:v1:results", JSON.stringify([{ gameId, mode: "practice", seed: "x", score: 500, rounds: [], durationMs: 30000, finishedAt: new Date().toISOString() }]));
  }, id);
  await page.reload();
  await shelf.scrollIntoViewIfNeeded();
  await expect(shelf).toBeVisible();
  await expect(shelf.locator(`a[href="/play/${id}?mode=practice"]`).first()).toHaveCount(0);
  if (isMobile) {
    await expect(page.getByTestId("new-progress")).toContainText(/1 of \d+ tried/);
    await expect(page.getByTestId("new-all")).toHaveAttribute("href", "/explore?category=new");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
