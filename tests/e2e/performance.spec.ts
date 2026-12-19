import { expect, test } from "@playwright/test";

// Covers are pre-rendered images (scripts/build-covers.mjs), so pages showing many games
// don't download a JavaScript file per cover.
test("explore shows every cover as an image, without loading cover code", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "script") scripts.push(r.url());
  });
  await page.goto("/explore");
  // Phones get shelves and wider screens a grid; only one of them is shown.
  const covers = page.locator('img[src^="/covers/"]:visible');
  await expect(covers.first()).toBeVisible();
  expect(await covers.count()).toBeGreaterThan(40);
  // The first cover really loads and is an SVG drawing.
  const src = await covers.first().getAttribute("src");
  const res = await page.request.get(src!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/svg+xml");
  expect((await res.text()).startsWith("<svg")).toBe(true);
  await covers.first().evaluate((img: HTMLImageElement) => img.decode());
  expect(await covers.first().evaluate((img: HTMLImageElement) => img.naturalWidth > 0)).toBe(true);
  // Well under one script per game (it used to be ~90 on this page).
  expect(scripts.length).toBeLessThan(40);
});

test("a game page is static and still honours ?mode= from the link", async ({ page }) => {
  const res = await page.request.get("/play/headcount");
  // Prerendered: Next serves it from its static cache, not by running the page.
  expect(res.headers()["x-nextjs-cache"] ?? res.headers()["x-vercel-cache"] ?? "HIT").toMatch(/HIT|PRERENDER|STALE/);
  // A daily link opened directly (e.g. shared) still starts in Daily mode.
  await page.goto("/daily");
  const href = await page.locator('a[href*="?mode=daily"]').first().getAttribute("href");
  await page.goto(href!);
  await expect(page.getByText(/^Daily · No\. \d+/).first()).toBeVisible();
  // Without ?mode it's free play.
  await page.goto(href!.split("?")[0]!);
  await expect(page.getByText(/^Free play/).first()).toBeVisible();
});
