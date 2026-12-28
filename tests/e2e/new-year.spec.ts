import { expect, test } from "@playwright/test";

/* The greeting over Home at midnight. The fireworks behind the games are in play-view.spec.ts. */
test("Home greets the new year at midnight, and only once", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 31, 23, 59, 54) });
  await page.goto("/");
  const wish = page.getByRole("dialog", { name: "Happy New Year 2027" });
  await expect(wish).toBeHidden();
  await expect(wish).toBeVisible({ timeout: 20_000 });
  await expect(wish.locator("canvas").first()).toBeAttached();
  await wish.getByRole("button", { name: "Continue" }).click();
  await expect(wish).toBeHidden();
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(wish).toBeHidden();
});

test("opened later that night, Home gives the greeting then; with less motion it stands still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(new Date(2027, 0, 1, 1, 30));
  await page.goto("/explore");
  await page.waitForLoadState("networkidle");
  const wish = page.getByRole("dialog", { name: "Happy New Year 2027" });
  await expect(wish).toBeHidden();
  await page.goto("/");
  await expect(wish).toBeVisible();
  await expect(wish.locator("canvas")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(wish).toBeHidden();
});
