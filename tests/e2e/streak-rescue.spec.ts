import { expect, type Page, test } from "@playwright/test";
import { gamesForPuzzle } from "../../src/platform/schedule";
import type { SimpleDaily } from "./simple-daily";

const puzzleOf = (d: Date) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 15)) / 86_400_000) + 1;

/**
 * Moves the clock to the day after a missed day with a simple game in its set. The day before that was
 * missed too, and took the week's freeze. (Never a Monday: a new week always has a fresh freeze.)
 */
async function loseAStreak(page: Page): Promise<{ missed: number; game: SimpleDaily; streak: number }> {
  let missed = Math.max(8, puzzleOf(new Date()));
  const simple = (p: number) => (["landmass", "outline"] as const).find((g) => gamesForPuzzle(p).includes(g));
  while (missed % 7 === 0 || !simple(missed)) missed++; // No. 7 is a Monday
  const at = (p: number) => new Date(2026, 11, 14 + p, 12);
  await page.clock.setFixedTime(at(missed + 1));
  const streak = 4;
  const rs = Array.from({ length: streak }, (_, i) => missed - 2 - i).map((p) => ({ gameId: "echo", mode: "daily", seed: `x${p}`, puzzle: p, score: 500, rounds: [{ quality: 1, points: 500 }], durationMs: 30_000, finishedAt: at(p).toISOString() }));
  await page.addInitScript((data) => {
    if (!localStorage.getItem("ff:v1:results")) localStorage.setItem("ff:v1:results", data);
  }, JSON.stringify(rs));
  return { missed, game: simple(missed)!, streak };
}

async function finish(page: Page, game: SimpleDaily) {
  const rounds = game === "landmass" ? 7 : 8;
  for (let r = 1; r <= rounds; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (game === "landmass") await page.locator('button[data-tone="b"]').click();
    else await page.locator('button[data-state="idle"]').first().click();
    await page.getByRole("button", { name: r === rounds ? /See results/ : /Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
}

test("a lost streak can be saved the day after, once", async ({ page }) => {
  test.setTimeout(120_000);
  const { missed, game, streak } = await loseAStreak(page);
  await page.goto("/");
  const save = page.getByTestId("streak-rescue");
  await expect(save).toContainText(`Save your ${streak}-day streak`);
  await save.click();
  await expect(page.getByTestId("catchup-card")).toBeVisible();
  await page.goto(`/play/${game}?mode=ghost&puzzle=${missed}&catchup=1`);
  await page.getByRole("button", { name: "Save my streak" }).click();
  await expect(page.getByTestId("ghost-bar")).toHaveCount(0);
  await finish(page, game);
  await expect(page.getByTestId("rank-view")).toContainText("Streak saved");
  // The big flame catches, and stays lit.
  await expect(page.getByTestId("streak-flare")).toHaveAttribute("data-big", "true");
  await expect(page.getByTestId("streak-flare")).toHaveAttribute("data-lit", "true");
  await expect(page.getByTestId("header-streak")).toContainText(String(streak + 1));
  await expect(page.getByTestId("rank-view")).toContainText(`${streak + 1} days in a row`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.goto("/daily");
  await expect(page.getByTestId("streak-rescue")).toHaveCount(0);
  await expect(page.getByTestId("streak-card")).toHaveAttribute("data-streak", String(streak + 1));
  await expect(page.getByTestId("catchup-status")).toContainText("caught up");
  // The puzzle is an ordinary duel again.
  await page.goto(`/play/${game}?mode=ghost&puzzle=${missed}`);
  await expect(page.getByTestId("ghost-intro")).toBeVisible();
});

test("the streak flame flares up when a new day counts, once a day", async ({ page }) => {
  test.setTimeout(120_000);
  const { missed, game } = await loseAStreak(page);
  // Play on the "missed" day itself: the freeze covered the day before, so four days become five.
  await page.clock.setFixedTime(new Date(2026, 11, 14 + missed, 12));
  await page.goto(`/play/${game}?mode=daily`);
  await page.getByRole("button", { name: /^Play/ }).first().click();
  await finish(page, game);
  const flare = page.getByTestId("streak-flare");
  await expect(flare).toHaveCount(1);
  await expect(flare).not.toHaveAttribute("data-big", "true");
  await expect(flare).toHaveAttribute("data-lit", "true");
  await expect(page.getByTestId("streak-note")).toContainText("5-day streak");
  // The sparks land in the top bar, which then counts up too, and nothing is left lying over the page.
  await expect(page.getByTestId("header-streak")).toContainText("5");
  await expect(page.getByTestId("streak-sparks")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  // Another go the same day doesn't grow the streak, so nothing flares.
  await page.getByRole("button", { name: "Play again" }).click();
  await finish(page, game);
  await expect(flare).toHaveCount(0);
});
