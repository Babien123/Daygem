import { expect, test } from "@playwright/test";
import { DAILY_POOL } from "../../src/platform/daily-pool";
import { puzzleNumberFor } from "../../src/platform/daily";
import { FIXED_DAILY } from "../../src/platform/fixed-daily";
import { gamesForPuzzle } from "../../src/platform/schedule";

const start = puzzleNumberFor(FIXED_DAILY.rotationFrom);
/** Noon on a puzzle's day (No. 1 is 15 December 2026). */
const noon = (puzzle: number) => new Date(2026, 11, 14 + puzzle, 12);
const dayOf = (id: string) => Array.from({ length: 16 }, (_, i) => start + i).find((p) => gamesForPuzzle(p).includes(id))!;

test("the home page shows the day's three approved games", async ({ page }) => {
  await page.clock.setFixedTime(noon(start));
  await page.goto("/");
  for (const id of gamesForPuzzle(start)) await expect(page.locator(`a[href*="/play/${id}"], [data-game="${id}"], img[src*="${id}"]`).first()).toBeAttached();
  await page.goto("/daily");
  await expect(page.locator('a[href*="?mode=daily"]').first()).toBeVisible();
  const ids = await page.locator('a[href*="?mode=daily"]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("href")!.split("/")[2]!.split("?")[0]!))]);
  expect(ids).toEqual(gamesForPuzzle(start));
});

for (const id of DAILY_POOL) {
  test(`${id} opens and starts as a daily`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.clock.install({ time: noon(dayOf(id)) });
    await page.goto(`/play/${id}?mode=daily`);
    await page.getByRole("button", { name: "Play daily challenge" }).click();
    await expect(page.getByRole("link", { name: "Quit game" })).toBeVisible({ timeout: 15_000 });
    expect(errors).toEqual([]);
  });
}
