import { expect, test, type Page } from "@playwright/test";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Ten capitals in free play, straight to the results screen. */
async function playCapitals(page: Page) {
  await page.goto("/play/capitals?mode=practice");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const card = page.getByTestId("capitals-card");
  for (let r = 1; r <= 10; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const answer = (await card.getAttribute("data-answer"))!;
    await page.getByRole("button", { name: new RegExp(`${esc(answer)}$`) }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
}

test("Rate this game: asked after the game, saved, then shown small next time", async ({ page }) => {
  await playCapitals(page);
  const card = page.getByTestId("rate-game");
  await expect(card).toBeVisible();
  await expect(card).toContainText("What did you think of Capitals?");
  await page.getByTestId("rate-4").click();
  await expect(page.getByTestId("rate-line")).toHaveText("Thanks! You gave it 4 of 5.");
  await expect(page.getByTestId("rate-4")).toHaveAttribute("aria-checked", "true");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("daygem:ratings") ?? "{}"));
  expect(saved.capitals.stars).toBe(4);

  // Next run: no question, just your own stars, which can still be changed.
  await playCapitals(page);
  await expect(card).not.toContainText("What did you think");
  await expect(page.getByTestId("rate-line")).toHaveText("Your rating");
  await expect(page.getByTestId("rate-4")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("rate-2").click();
  await expect(page.getByTestId("rate-line")).toHaveText("Thanks! You gave it 2 of 5.");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("daygem:ratings")!).capitals.stars)).toBe(2);
});

test("Rate this game: the main button stays above the rating on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await playCapitals(page);
  const main = page.getByRole("button", { name: /Play again/ }).first();
  const mb = (await main.boundingBox())!;
  const rb = (await page.getByTestId("rate-game").boundingBox())!;
  expect(mb.y + mb.height).toBeLessThanOrEqual(740);
  expect(rb.y).toBeGreaterThan(mb.y);
});

test("Rate this game: 1 or 2 stars ask what was wrong, 3+ clears it", async ({ page }) => {
  await playCapitals(page);
  await expect(page.getByTestId("rate-why")).toHaveCount(0);
  await page.getByTestId("rate-2").click();
  await expect(page.getByTestId("rate-why")).toBeVisible();
  await page.getByTestId("why-too-hard").click();
  await page.getByTestId("why-boring").click();
  await expect(page.getByTestId("why-boring")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("rate-why")).toContainText("Thanks, that helps");
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem("daygem:ratings")!).capitals);
  expect((await stored()).reasons).toEqual(["too-hard", "boring"]);
  await page.getByTestId("rate-4").click();
  await expect(page.getByTestId("rate-why")).toHaveCount(0);
  expect((await stored()).reasons).toBeUndefined();
});

test("Library: players' average stars on cards once enough have rated", async ({ page }) => {
  await page.goto("/explore");
  await page.evaluate(() =>
    localStorage.setItem("daygem:popular", JSON.stringify({ at: Date.now(), counts: {}, trend: {}, ratings: { capitals: { avg: 4.64, n: 12 }, flags: { avg: 5, n: 2 } } })),
  );
  await page.reload();
  const pills = page.locator('[data-testid="star-pill"]:visible');
  await expect(pills).toHaveCount(1);
  await expect(pills.first()).toContainText("4.6");
});
