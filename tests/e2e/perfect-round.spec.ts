import { expect, test } from "@playwright/test";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("Perfect round: ten right capitals show the banner before the results", async ({ page }) => {
  await page.goto("/play/capitals?mode=practice");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const card = page.getByTestId("capitals-card");
  for (let r = 1; r <= 10; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const answer = (await card.getAttribute("data-answer"))!;
    await page.getByRole("button", { name: new RegExp(`${esc(answer)}$`) }).click();
  }
  await expect(page.getByTestId("perfect-flash")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("perfect-flash")).toContainText("Perfect round!");
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("perfect-flash")).toHaveCount(0);
});

test("Perfect round: one miss means no banner", async ({ page }) => {
  await page.goto("/play/capitals?mode=practice");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const card = page.getByTestId("capitals-card");
  for (let r = 1; r <= 10; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const answer = (await card.getAttribute("data-answer"))!;
    if (r === 5) await page.locator('button[data-state="idle"]').filter({ hasNotText: answer }).first().click();
    else await page.getByRole("button", { name: new RegExp(`${esc(answer)}$`) }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("perfect-flash")).toHaveCount(0);
});
