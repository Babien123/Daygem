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

test("trying the last new game pops a toast, and the shelf then says every new game is tried", async ({ page }) => {
  const res = await page.request.get("/explore?category=new");
  const ids = [...new Set([...(await res.text()).matchAll(/\/play\/([a-z0-9]+)\?mode=practice/g)].map((m) => m[1]!))];
  expect(ids.length).toBeGreaterThan(1);
  const store = (list: string[]) =>
    page.evaluate((l) => {
      const now = new Date().toISOString();
      localStorage.setItem("ff:v1:results", JSON.stringify(l.map((gameId) => ({ gameId, mode: "practice", seed: "x", score: 500, rounds: [], durationMs: 30000, finishedAt: now }))));
      window.dispatchEvent(new StorageEvent("storage", { key: "ff:v1:results" }));
    }, list);

  await page.goto("/explore");
  await store(ids.slice(1));
  await page.reload();
  // The page must have read the stored results first (cards show them once it has), or there is no "before" to compare with.
  await expect(page.getByTestId(`best-${ids[1]}`).first()).toContainText("500");
  await expect(page.getByTestId("new-done-toast")).toHaveCount(0);
  await store(ids);
  await expect(page.getByTestId("new-done-toast")).toContainText("Every new game tried");

  await page.goto("/");
  const cleared = page.getByTestId("new-cleared");
  await cleared.scrollIntoViewIfNeeded();
  await expect(cleared).toContainText(`all ${ids.length}`);
  await expect(page.getByTestId("new-progress")).toHaveCount(0);
  // The sparks are a one-time moment: marked once they've played.
  await expect.poll(() => page.evaluate(() => localStorage.getItem("daygem:new-cleared"))).not.toBeNull();
});
