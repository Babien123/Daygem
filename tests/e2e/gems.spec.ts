import { expect, test } from "@playwright/test";

/** Local puzzle number for a date (No. 1 = 15 Dec 2026). */
const puzzleOf = (d: Date) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 15)) / 86_400_000) + 1;

test("finishing the whole Daily Set collects the gem of the day", async ({ page }) => {
  // Find a day whose set has Landmass (a simple, fixed flow) and play the other two "already".
  let day = new Date();
  let games: string[] = [];
  for (let d = 0; d < 40; d++) {
    day = new Date();
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() + d);
    await page.clock.setFixedTime(day);
    await page.goto("/daily");
    const links = page.locator('a[href*="?mode=daily"]');
    await expect(links.first()).toBeVisible();
    games = await links.evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute("href")!.split("/")[2]!.split("?")[0]!))]);
    if (games.includes("landmass")) break;
  }
  expect(games).toContain("landmass");
  const p = puzzleOf(day);
  await expect(page.getByTestId("todays-gem")).toContainText("Finish all three");
  const gem = (await page.getByTestId("todays-gem").getAttribute("data-gem"))!;

  await page.evaluate(
    ([others, pz, at]) => {
      const rs = (others as string[]).map((g, i) => ({ gameId: g, mode: "daily", seed: "x", puzzle: pz, score: 500, rounds: [{ quality: 1, points: 500 }], durationMs: 1000, finishedAt: new Date((at as number) - 60_000 + i).toISOString() }));
      localStorage.setItem("ff:v1:results", JSON.stringify(rs));
    },
    [games.filter((g) => g !== "landmass"), p, day.getTime()] as const,
  );
  await page.goto("/daily");
  await expect(page.getByTestId("todays-gem")).toContainText("the last game");

  await page.goto("/play/landmass?mode=daily");
  await page.getByRole("button", { name: "Play daily challenge" }).click();
  for (let r = 1; r <= 7; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await page.locator('button[data-tone="b"]').click();
    await page.getByRole("button", { name: r === 7 ? /See results/ : /Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
  const earned = page.getByTestId("gem-earned");
  await expect(earned).toBeVisible();
  await expect(earned).toContainText(gem[0]!.toUpperCase() + gem.slice(1));
  await expect(page.getByTestId("gem-forge")).toBeVisible();

  await page.goto("/daily");
  await expect(page.getByTestId("todays-gem")).toHaveAttribute("data-collected", "true");
  await page.goto("/profile#gems");
  await expect(page.getByTestId("gem-total")).toHaveText("1");
  await expect(page.getByTestId("gem-collection").locator(`li[data-have] [data-gem="${gem}"]`)).toHaveCount(1);
});

test("league tiers are gems", async ({ page }) => {
  await page.goto("/leagues");
  const ladder = page.getByRole("list", { name: /League tiers/ });
  await expect(ladder).toContainText("Diamond");
  await expect(ladder).toContainText("Sapphire");
  await expect(ladder).toContainText("Quartz");
});
