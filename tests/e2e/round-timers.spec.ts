import { expect, test } from "@playwright/test";

// Regression: from round 2 on, the round timer in the quiz games used a stale copy of the game state
// and never ended the round. Answer round 1, then let round 2 run out.
for (const [id, ms] of [["capitals", 8000], ["spellbound", 7000]] as const) {
  test(`${id}: an unanswered round times out after round 1 too`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto(`/play/${id}?mode=practice`);
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect(page.getByTestId("round")).toHaveText(/^1 \//, { timeout: 8000 });
    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("round")).toHaveText(/^2 \//);
    // Round 2 times out by itself, shows the answer, then moves on.
    await expect(page.getByTestId("round")).toHaveText(/^3 \//, { timeout: ms + 6000 });
  });
}
