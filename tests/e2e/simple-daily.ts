import { expect, type Page } from "@playwright/test";

/** Games with a short, fixed flow that the daily tests can play through. */
const SIMPLE = ["landmass", "outline"] as const;
export type SimpleDaily = (typeof SIMPLE)[number];

/**
 * Moves the browser clock to the first day (from today) whose Daily Set has Landmass or Outline,
 * and returns that day, the game, and every game in that day's set.
 */
export async function goToASimpleDailyDay(page: Page): Promise<{ day: Date; game: SimpleDaily; games: string[] }> {
  for (let d = 0; d < 40; d++) {
    const day = new Date();
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() + d);
    await page.clock.setFixedTime(day);
    await page.goto("/daily");
    const links = page.locator('a[href*="?mode=daily"]');
    await expect(links.first()).toBeVisible();
    const games = await links.evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("href")!.split("/")[2]!.split("?")[0]!))]);
    const game = SIMPLE.find((g) => games.includes(g));
    if (game) return { day, game, games };
  }
  throw new Error("No Landmass or Outline day in the next 40 days");
}

/** Plays a whole daily run of Landmass or Outline (from the intro) to the results screen. */
export async function playSimpleDaily(page: Page, game: SimpleDaily, { again = false } = {}) {
  await page.goto(`/play/${game}?mode=daily`);
  await page.getByRole("button", { name: again ? "Play again" : "Play daily challenge" }).click();
  const rounds = game === "landmass" ? 7 : 8;
  for (let r = 1; r <= rounds; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (game === "landmass") await page.locator('button[data-tone="b"]').click();
    else await page.locator('button[data-state="idle"]').first().click();
    await page.getByRole("button", { name: r === rounds ? /See results/ : /Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
}

export const GAME_TITLE: Record<SimpleDaily, string> = { landmass: "Landmass", outline: "Outline" };
