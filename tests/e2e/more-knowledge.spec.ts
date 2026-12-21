import { expect, type Page, test } from "@playwright/test";

async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByTestId(id)).toBeVisible({ timeout: 20_000 });
}
async function results(page: Page, min = 1) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
}
const nextButton = (page: Page) => page.getByRole("button", { name: /^(Next|See results)/ });

test("Hunch: call early, miss once, take a clue", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "hunch");
  const game = page.getByTestId("hunch");
  for (let r = 0; r < 6; r++) {
    await expect(game).toHaveAttribute("data-round", String(r));
    await expect(game).toHaveAttribute("data-phase", "guess");
    const answer = (await game.getAttribute("data-answer"))!;
    if (r === 1) {
      await page.getByTestId("hunch-more").click();
      await expect(game).toHaveAttribute("data-clues", "2");
      await expect(page.getByTestId("hunch-clue")).toHaveCount(2);
    }
    if (r === 2) {
      await page.locator(`[data-testid="hunch-card"]:not([data-name="${answer}"])`).first().click();
      await expect(game).toHaveAttribute("data-clues", "2");
    }
    await page.locator(`[data-testid="hunch-card"][data-name="${answer}"]`).click();
    await expect(game).toHaveAttribute("data-phase", "done");
    await nextButton(page).click();
  }
  // 4 × 250 with combo, 180, 180 − 40
  await results(page, 1200);
});

test("Epochs: fill three boards, one wrong square", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "epochs");
  const game = page.getByTestId("epochs");
  for (let b = 0; b < 3; b++) {
    await expect(game).toHaveAttribute("data-board", String(b));
    await expect(game).toHaveAttribute("data-phase", "play");
    for (let n = 0; n < 9; n++) {
      const tile = page.getByTestId("epochs-tile").first();
      const row = Number(await tile.getAttribute("data-row"));
      const col = Number(await tile.getAttribute("data-col"));
      await tile.click();
      if (b === 0 && n === 0) {
        const wrong = page.locator(`[data-testid="epochs-cell"][data-row="${(row + 1) % 3}"][data-col="${col}"]`);
        await wrong.click();
        await expect(wrong).toHaveAttribute("data-state", "wrong");
      }
      await page.locator(`[data-testid="epochs-cell"][data-row="${row}"][data-col="${col}"]`).click();
    }
    await expect(game).toHaveAttribute("data-phase", "done");
    await nextButton(page).click();
  }
  await results(page, 26 * 40);
});

test("Formula: solve the sums, one slip", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "formula");
  const game = page.getByTestId("formula");
  for (let r = 0; r < 8; r++) {
    await expect(game).toHaveAttribute("data-round", String(r));
    await expect(game).toHaveAttribute("data-phase", "ask");
    const answer = Number(await game.getAttribute("data-answer"));
    const typed = String(r === 3 ? (answer > 5000 ? answer - 1000 : answer + 1000) : answer);
    for (const d of typed) await page.locator(`[data-k="${d}"]`).click();
    await expect(page.getByTestId("formula-typed")).toHaveText(typed);
    await page.locator('[data-k="ok"]').click();
    await expect(game).toHaveAttribute("data-phase", "reveal");
    await nextButton(page).click();
  }
  await results(page, 7 * 100);
});

test("Roll Call: name the absentees, with a hint and a wrong guess", async ({ page, isMobile }) => {
  test.setTimeout(150_000);
  await start(page, "rollcall");
  const game = page.getByTestId("rollcall");
  for (let r = 0; r < 8; r++) {
    await expect(game).toHaveAttribute("data-round", String(r));
    await expect(game).toHaveAttribute("data-phase", "ask");
    if (r === 1) {
      // A present member is "already here", not a miss.
      const present = (await game.getAttribute("data-present"))!.split("|")[0]!;
      await page.keyboard.type(present);
      await page.keyboard.press("Enter");
      await expect(page.getByText(/is already here/)).toBeVisible();
      await page.getByRole("button", { name: "Hint" }).click();
    }
    if (r === 2) {
      await page.keyboard.type("Zzyzx");
      await page.keyboard.press("Enter");
      await expect(page.getByText("Not Zzyzx")).toBeVisible();
    }
    for (let k = 0; k < 2; k++) {
      const missing = (await game.getAttribute("data-missing"))!;
      if ((await game.getAttribute("data-phase")) !== "ask" || !missing) break;
      const name = missing.split("|")[0]!;
      if (isMobile && /^[A-Za-z]+$/.test(name)) {
        // On a phone, use the on-screen keys.
        for (const ch of name.toUpperCase()) await page.getByTestId("keyboard").locator(`[data-key="${ch}"]`).click();
        await page.getByRole("button", { name: "Call" }).click();
      } else {
        await page.keyboard.type(name);
        await page.keyboard.press("Enter");
      }
    }
    await expect(game).toHaveAttribute("data-phase", "reveal");
    await nextButton(page).click();
  }
  await results(page, 900);
});
