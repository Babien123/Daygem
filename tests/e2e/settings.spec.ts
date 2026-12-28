import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS;
/** How many covers and lights on the page are moving by themselves. */
const loops = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((a) => {
        const name = (a as CSSAnimation).animationName ?? "";
        return /wander|youDrift|drift|float|breathe|idle|sheen/i.test(name) && !/play|start/i.test(name) && a.playState === "running";
      }).length,
  );
/** Counts calls to the phone's vibration motor. */
const countBuzzes = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { buzzes: number };
    w.buzzes = 0;
    navigator.vibrate = () => (w.buzzes++, true);
  });
const buzzes = (page: Page) => page.evaluate(() => (window as unknown as { buzzes: number }).buzzes);

test("settings are one tap from your profile and are remembered", async ({ page, isMobile }) => {
  await page.goto("/profile");
  await page.getByTestId("settings-link").click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  await page.getByText("Low", { exact: true }).click();
  const covers = page.getByRole("switch", { name: "Moving covers" });
  await expect(covers).toBeChecked();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/settings-${isMobile ? "mobile" : "desktop"}.png` });
  await covers.click();
  await page.reload();
  await expect(page.getByRole("radio", { name: "Low" })).toBeChecked();
  await expect(covers).not.toBeChecked();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/settings-off-${isMobile ? "mobile" : "desktop"}.png` });
  // Nothing wider than the screen.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("moving covers off: covers and the light behind them stand still", async ({ page }) => {
  await page.goto("/settings");
  await expect.poll(() => loops(page)).toBeGreaterThan(0);
  await page.getByRole("switch", { name: "Moving covers" }).click();
  await expect.poll(() => loops(page)).toBe(0);
  for (const path of ["/", "/explore", "/play/echo?mode=practice", "/profile"]) {
    await page.goto(path);
    await page.waitForTimeout(800);
    expect(await loops(page), path).toBe(0);
  }
  await page.goto("/settings");
  await page.getByRole("switch", { name: "Moving covers" }).click();
  await expect.poll(() => loops(page)).toBeGreaterThan(0);
});

test("vibration has its own switch, and follows the sound until it is used", async ({ page, isMobile }) => {
  await countBuzzes(page);
  await page.goto("/settings");
  const vib = page.getByRole("switch", { name: "Vibration" });
  if (!isMobile) return void (await expect(vib).toHaveCount(0));
  await expect(vib).toBeChecked();
  await page.getByText("Off", { exact: true }).click();
  await expect(vib).not.toBeChecked();
  // Silent, but still felt.
  await vib.click();
  await expect(vib).toBeChecked();
  expect(await buzzes(page)).toBe(1);
  await page.goto("/explore");
  await page.locator('a[href^="/play/"]').first().click();
  await expect.poll(() => buzzes(page)).toBeGreaterThan(0);
  // Heard, but not felt.
  await page.goto("/settings");
  await page.getByText("Normal", { exact: true }).click();
  await vib.click();
  await page.goto("/explore");
  await page.locator('a[href^="/play/"]').first().click();
  await expect(page).toHaveURL(/\/play\//);
  expect(await buzzes(page)).toBe(0);
});

test("a device that asks for less motion is told so", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/settings");
  const covers = page.getByRole("switch", { name: "Moving covers" });
  await expect(covers).toBeDisabled();
  await expect(covers).not.toBeChecked();
});
