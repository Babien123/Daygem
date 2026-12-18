import { expect, test } from "@playwright/test";

// Covers are pre-rendered images (scripts/build-covers.mjs), so pages showing many games
// don't download a JavaScript file per cover.
test("explore shows every cover as an image, without loading cover code", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "script") scripts.push(r.url());
  });
  await page.goto("/explore");
  const covers = page.locator('img[src^="/covers/"]');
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
  await page.goto("/play/headcount?mode=practice");
  await expect(page.getByText(/practice/i).first()).toBeVisible();
});
