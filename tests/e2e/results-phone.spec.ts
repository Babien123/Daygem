import { expect, test, type Page } from "@playwright/test";
import { goToASimpleDailyDay, playSimpleDaily } from "./simple-daily";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A signed-in admin with a long streak and the freeze used: the widest the top bar gets. */
async function widestHeader(page: Page) {
  const base = process.env.PW_BASE ?? "http://localhost:3100";
  await page.context().addCookies([{ name: "daygem_admin_ui", value: "1", url: base }]);
}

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

for (const size of [{ width: 320, height: 568 }, { width: 360, height: 640 }, { width: 412, height: 780 }]) {
  test(`phone results at ${size.width}px: no zooming out or sliding sideways, and Play again is fully in view`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone layout");
    await page.setViewportSize(size);
    await widestHeader(page);
    await playCapitals(page);
    await expect(page.getByTestId("admin-chip")).toBeVisible();

    // On an emulated phone the window itself grows with content that sticks out, so compare with the size set above.
    const view = () =>
      page.evaluate(() => {
        window.scrollTo(200, window.scrollY);
        const vv = window.visualViewport!;
        const x = window.scrollX;
        window.scrollTo(0, window.scrollY);
        return { inner: window.innerWidth, scale: vv.scale, x, header: Math.max(...[...document.querySelectorAll("header a, header button")].map((e) => e.getBoundingClientRect().right)) };
      });
    // Through the whole reveal, not only at rest.
    for (let i = 0; i < 6; i++) {
      const v = await view();
      expect(v.inner).toBe(size.width);
      expect(v.scale).toBeGreaterThanOrEqual(1);
      expect(v.x).toBe(0);
      expect(v.header).toBeLessThanOrEqual(size.width);
      await page.waitForTimeout(400);
    }

    // A long board, as on a busy day: the button floats over it from the first moment.
    await page.addStyleTag({ content: '[data-testid="rank-hero"], [data-testid="live-rank"] { min-height: 900px; }' });
    const again = page.getByRole("button", { name: "Play again" });
    const box = (await again.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(size.height - 20);
  });
}

test("phone results after a daily: the next daily stays in reach from the top of the page to the bottom", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout");
  await page.setViewportSize({ width: 360, height: 640 });
  const { game } = await goToASimpleDailyDay(page);
  await playSimpleDaily(page, game);
  const next = page.getByTestId("next-daily");
  await expect(next).toContainText("Next daily · 2 of 3");
  for (const at of [0, 0.5, 1]) {
    await page.evaluate((f) => window.scrollTo({ top: f * document.documentElement.scrollHeight, behavior: "instant" }), at);
    await expect(next).toBeInViewport({ ratio: 1 });
  }
  await next.click();
  await expect(page).toHaveURL(/\/play\/[a-z-]+\?mode=daily/);
  await expect(page).not.toHaveURL(new RegExp(`/play/${game}\\?`));
});

test("a tap that skips the reveal leaves the light on Play again turning at its own pace", async ({ page }) => {
  await playCapitals(page);
  /** How long one round takes, for every endless animation on the results. */
  const loops = () =>
    page.getByTestId("results").evaluate((el) =>
      el.getAnimations({ subtree: true }).map((a) => a.effect!.getComputedTiming()).filter((t) => t.iterations === Infinity).map((t) => Number(t.duration)),
    );
  const before = await loops();
  expect(before.length).toBeGreaterThan(0);
  await page.getByTestId("final-score").click();
  await expect(page.getByTestId("results")).toHaveAttribute("data-skip", "true");
  const after = await loops();
  // Still alive, and nothing goes round so fast that it flickers.
  expect(after.length).toBeGreaterThan(0);
  expect(Math.min(...after)).toBeGreaterThanOrEqual(1000);
});
