import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}

test("Afterimage: rebuild the pattern, then lose all lives", async ({ page, isMobile }) => {
  await start(page, "afterimage");
  const board = page.getByTestId("afterimage-board");
  // Level 1: read the lit tiles while they show, then tap them back.
  await expect(board.locator('[data-state="lit"]')).toHaveCount(3);
  const lit = await board.locator('[data-state="lit"]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  await shot(page, "afterimage-show", isMobile);
  expect(lit).toHaveLength(3);
  await expect(board.locator('[data-state="lit"]')).toHaveCount(0);
  for (const name of lit) await page.getByRole("button", { name: name!, exact: true }).dispatchEvent("pointerdown");
  await expect(page.getByText("Perfect recall")).toBeVisible();
  await shot(page, "afterimage-cleared", isMobile);
  // Then miss on purpose: tap tiles that weren't lit, three per life.
  for (let life = 0; life < 3; life++) {
    await expect(page.getByText(/Tap the \d+ tiles/)).toBeVisible({ timeout: 8000 });
    const wrong = await board.locator("button:not([data-pattern])").evaluateAll((els) => els.slice(0, 3).map((e) => e.getAttribute("aria-label")));
    for (const name of wrong) await page.getByRole("button", { name: name!, exact: true }).dispatchEvent("pointerdown");
    if (life === 0) await shot(page, "afterimage-failed", isMobile);
  }
  await expect(page.getByText("Out of lives")).toBeVisible();
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 6000 });
});

test("Ballpark: slide, lock in, see the real distance, six rounds", async ({ page, isMobile }) => {
  await start(page, "ballpark");
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const slider = page.getByRole("slider", { name: "Your distance guess" });
    await slider.fill(String(0.3 + r * 0.08));
    if (r === 1) await shot(page, "ballpark", isMobile);
    await page.getByRole("button", { name: "Lock in" }).click();
    await expect(page.getByText("Real distance")).toBeVisible();
    if (r === 1) {
      await page.waitForTimeout(1000);
      await shot(page, "ballpark-reveal", isMobile);
    }
    await page.getByRole("button", { name: r === 6 ? /See results/ : /^Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Next in Line: ten sequences with a rule shown after each", async ({ page, isMobile }) => {
  await start(page, "next-in-line");
  for (let r = 1; r <= 10; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (r === 1) await shot(page, "nextinline", isMobile);
    await page.keyboard.press("1");
    await expect(page.getByText(/^Rule: /)).toBeVisible();
    if (r === 1) await shot(page, "nextinline-reveal", isMobile);
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 6000 });
});

test("Fold: watch the folds, pick an unfolded sheet, eight rounds", async ({ page, isMobile }) => {
  await start(page, "fold");
  for (let r = 1; r <= 8; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (r === 3) {
      await page.waitForTimeout(3500);
      await shot(page, "fold", isMobile);
    }
    await page.getByRole("button", { name: "Option 2" }).click();
    await expect(page.getByText(/Right\.|The green one is right/)).toBeVisible();
    if (r === 3) await shot(page, "fold-reveal", isMobile);
    await page.getByRole("button", { name: r === 8 ? /See results/ : /^Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Dead On: start, the clock fades, stop near the target", async ({ page, isMobile }) => {
  await start(page, "deadon");
  for (let r = 1; r <= 5; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const stage = page.getByTestId("deadon-stage");
    const target = Number((await page.getByText(/Stop at exactly/).textContent())!.match(/([\d.]+) s/)![1]) * 1000;
    if (r === 1) await shot(page, "deadon", isMobile);
    await stage.dispatchEvent("pointerdown");
    if (r === 1) {
      await page.waitForTimeout(1300);
      await shot(page, "deadon-running", isMobile);
      await page.waitForTimeout(target - 1300 - 60);
    } else await page.waitForTimeout(target - 60);
    await stage.dispatchEvent("pointerdown");
    await expect(page.getByText(/Dead on!|Incredible|Very close|Not bad|Way too/)).toBeVisible();
    if (r === 1) await shot(page, "deadon-result", isMobile);
    await page.getByRole("button", { name: r === 5 ? /See results/ : /^Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});
