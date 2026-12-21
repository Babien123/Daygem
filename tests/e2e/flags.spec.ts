import { expect, test } from "@playwright/test";

/** Flags and Flag Rush, with the free-play theme picker. */

test("Flags: pick a theme, answer ten flags, theme shows on the results", async ({ page }) => {
  await page.goto("/play/flags?mode=practice");
  const picker = page.getByTestId("theme-picker");
  await expect(picker).toBeVisible();
  await picker.getByRole("radio", { name: "Africa" }).click();
  await expect(picker.getByRole("radio", { name: "Africa" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  for (let r = 1; r <= 10; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await expect(page.getByTestId("flags-stage")).toContainText("Africa");
    const code = await page.getByTestId("flags-stage").getAttribute("data-answer");
    await expect(page.getByTestId("flags-flag")).toBeVisible();
    // Miss round 2 on purpose: the flag you picked is shown so you learn the difference.
    if (r === 2) {
      await page.locator(`button[data-code]:not([data-code="${code}"])`).first().click();
      await expect(page.getByText(/^That one is /)).toBeVisible();
    } else await page.locator(`button[data-code="${code}"]`).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/Free play · Africa/).first()).toBeVisible();
  // The choice is remembered for next time.
  await page.goto("/play/flags?mode=practice");
  await expect(page.getByTestId("theme-picker").getByRole("radio", { name: "Africa" })).toHaveAttribute("aria-checked", "true");
});

test("Flag Rush: name flags for 45 seconds with two options", async ({ page }) => {
  await page.clock.install();
  await page.goto("/play/flagrush?mode=practice");
  await page.getByTestId("theme-picker").getByRole("radio", { name: "Lookalikes" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.clock.runFor(2500);
  for (let i = 0; i < 12; i++) {
    const code = await page.getByTestId("flagrush-card").getAttribute("data-answer");
    await expect(page.locator("button[data-code]")).toHaveCount(2);
    await page.locator(`button[data-code="${code}"]`).click();
    await page.clock.runFor(400);
  }
  await page.clock.runFor(46_000);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
  await expect.poll(async () => Number(await page.getByTestId("final-score").getAttribute("data-score")), { timeout: 8000 }).toBeGreaterThan(1200);
});

test("Flags opened as a daily while not in today's set runs as free play, with the picker", async ({ page }) => {
  await page.goto("/play/flags?mode=daily");
  // Not in the Daily Set yet, so it falls back to free play (GameRunner), which offers themes.
  await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await expect(page.getByTestId("theme-picker")).toBeVisible();
});

test("Find the Flag: a country name, four flags; names show after each answer", async ({ page }) => {
  await page.goto("/play/findflag?mode=practice");
  await page.getByTestId("theme-picker").getByRole("radio", { name: "Europe" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  for (let r = 1; r <= 10; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const code = await page.getByTestId("findflag-card").getAttribute("data-answer");
    await expect(page.locator("button[data-code]")).toHaveCount(4);
    if (r === 3) await page.locator(`button[data-code]:not([data-code="${code}"])`).first().click();
    else await page.locator(`button[data-code="${code}"]`).click();
    await expect(page.locator(`button[data-code="${code}"]`)).toHaveAttribute("data-state", "answer");
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/Free play · Europe/).first()).toBeVisible();
});

for (const id of ["outline", "shaperush", "capitals", "landmass", "duenorth"]) {
  test(`${id} offers continent themes in free play`, async ({ page }) => {
    await page.goto(`/play/${id}?mode=practice`);
    const picker = page.getByTestId("theme-picker");
    await picker.getByRole("radio", { name: "Africa" }).click();
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect(page.getByRole("link", { name: "Quit game" })).toBeVisible();
  });
}
