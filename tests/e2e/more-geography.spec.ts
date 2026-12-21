import { expect, type Page, test } from "@playwright/test";

async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page, min = 1) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
}

test("Zoom Out: name seven countries early, miss one on purpose", async ({ page }) => {
  test.setTimeout(240_000);
  await start(page, "zoomout");
  const game = page.getByTestId("zoomout");
  for (let i = 0; i < 8; i++) {
    await expect(game).toHaveAttribute("data-round", String(i), { timeout: 15_000 });
    await expect(game).toHaveAttribute("data-phase", "zoom");
    await expect(page.getByTestId("zoomout-km")).toHaveText(/\d km/);
    const answer = (await game.getAttribute("data-answer"))!;
    if (i === 2) {
      const wrong = game.locator(`button[data-name]:not([data-name="${answer}"])`).first();
      await wrong.click();
      await expect(game).toHaveAttribute("data-phase", "reveal");
      await expect(wrong).toHaveAttribute("data-state", "picked");
    } else {
      await game.locator(`button[data-name="${answer}"]`).click();
      await expect(game).toHaveAttribute("data-phase", "reveal");
      await expect(game.locator(`button[data-name="${answer}"]`)).toHaveAttribute("data-state", "answer");
    }
    await page.getByTestId("zoomout-next").click();
  }
  // Seven right and early: each worth well over the 60 base.
  await results(page, 7 * 200);
});

test("Daylight: call day or night for 45 seconds, one wrong call", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "daylight");
  const game = page.getByTestId("daylight");
  await expect(game).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("daylight-clock")).toHaveText(/\d{2}:\d{2}/);
  let calls = 0;
  let missed = false;
  while (!(await page.getByTestId("final-score").isVisible())) {
    const card = page.getByTestId("daylight-card");
    const answer = await card.getAttribute("data-answer", { timeout: 1000 }).catch(() => null);
    if (!answer) continue;
    if ((await game.getAttribute("data-frozen")) !== null) {
      await page.waitForTimeout(100);
      continue;
    }
    const city = await card.getAttribute("data-city");
    const wrongNow = !missed && calls === 4;
    const pick = (answer === "day") !== wrongNow ? "daylight-day" : "daylight-night";
    await page.getByTestId(pick).click({ timeout: 2000 }).catch(() => {});
    calls++;
    if (wrongNow) {
      missed = true;
      await expect(game).toHaveAttribute("data-frozen", "true");
    } else {
      // The next city comes up.
      await expect(card).not.toHaveAttribute("data-city", city!, { timeout: 3000 }).catch(() => {});
    }
    await page.waitForTimeout(250);
  }
  expect(missed).toBe(true);
  await results(page, 10 * 100);
});
