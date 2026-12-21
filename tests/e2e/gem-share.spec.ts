import { expect, test } from "@playwright/test";

/** Local puzzle number for a date (No. 1 = 15 Dec 2026). */
const puzzleOf = (d: Date) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 15)) / 86_400_000) + 1;

test("a collected gem can be shared as a picture from the collection", async ({ page }) => {
  await page.goto("/daily");
  const links = page.locator('a[href*="?mode=daily"]');
  await expect(links.first()).toBeVisible();
  const games = await links.evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("href")!.split("/")[2]!.split("?")[0]!))]);
  const gem = (await page.getByTestId("todays-gem").getAttribute("data-gem"))!;
  const name = gem[0]!.toUpperCase() + gem.slice(1);
  const p = puzzleOf(new Date());
  // Today's whole set played, every round perfect: a flawless gem.
  await page.evaluate(
    ([ids, pz]) => {
      const rs = (ids as string[]).map((g, i) => ({ gameId: g, mode: "daily", seed: "x", puzzle: pz, score: 500, rounds: [{ quality: 1, points: 500 }], durationMs: 1000, finishedAt: new Date(Date.now() - 60_000 + i).toISOString() }));
      localStorage.setItem("ff:v1:results", JSON.stringify(rs));
    },
    [games, p] as const,
  );

  await page.goto("/profile#gems");
  await page.getByTestId(`gem-kind-${gem}`).click();
  const viewer = page.getByTestId("gem-viewer");
  await expect(viewer.getByRole("heading", { name })).toBeVisible();
  await viewer.getByTestId("gem-share").click();

  const sheet = page.getByTestId("share-sheet");
  await expect(sheet.getByRole("heading", { name: `Share your ${name}` })).toBeVisible();
  const img = sheet.getByTestId("share-image");
  await expect(img).toBeVisible();
  expect(await img.evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight])).toEqual([1080, 1350]);
  await expect(sheet.getByTestId("share-text")).toContainText(`${name} collected · Daygem No. ${p}`);
  await expect(sheet.getByRole("link", { name: "Save picture" })).toHaveAttribute("download", `daygem-${gem}-${p}.png`);

  // Escape closes only the sheet; the viewer stays until the next Escape.
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(viewer).toBeVisible();
  // Clicking the sheet's backdrop doesn't close the viewer behind it either.
  await viewer.getByTestId("gem-share").click();
  await expect(sheet).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(sheet).toHaveCount(0);
  await expect(viewer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
});

test("a gem you don't have yet has nothing to share", async ({ page }) => {
  await page.goto("/profile#gems");
  await page.getByTestId("gem-kind-diamond").click();
  await expect(page.getByTestId("gem-viewer").getByRole("heading", { name: "Undiscovered" })).toBeVisible();
  await expect(page.getByTestId("gem-share")).toHaveCount(0);
});
