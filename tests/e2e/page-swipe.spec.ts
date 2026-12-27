import { expect, test, type Page } from "@playwright/test";

/** Phones: a sideways swipe turns between Home, Games, Profile, League and Ranks. */

/** A real finger, through the browser's own touch input: down, across in small steps, and up. */
async function swipe(page: Page, dx: number, { y = 420, dy = 0, steps = 10, gap = 12, hold = 0 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const w = page.viewportSize()!.width;
  const x0 = dx < 0 ? w * 0.85 : w * 0.15;
  const at = (k: number) => [{ x: x0 + dx * k, y: y + dy * k }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
  for (let i = 1; i <= steps; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(i / steps) });
    await page.waitForTimeout(gap);
  }
  if (hold) await page.waitForTimeout(hold);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}

const settled = async (page: Page, path: string) => {
  await expect(page).toHaveURL(new RegExp(`${path === "/" ? ":\\d+/" : path}$`));
  await expect(page.locator("[data-pane]")).toHaveCount(0);
  await expect(page.locator("html[data-swipe-hold]")).toHaveCount(0);
  await expect(page.locator("#main")).not.toHaveAttribute("style", /transform/);
};

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(!isMobile, "phones only");
  await page.goto("/");
  await expect(page.getByTestId("today-hero")).toBeVisible();
});

test("swiping walks through all five pages and back again", async ({ page }) => {
  for (const path of ["/explore", "/profile", "/leagues", "/leaderboards"]) {
    await swipe(page, -260);
    await settled(page, path);
  }
  // Nothing beyond the last page.
  await swipe(page, -260);
  await settled(page, "/leaderboards");
  for (const path of ["/leagues", "/profile", "/explore", "/"]) {
    await swipe(page, 260);
    await settled(page, path);
  }
  await swipe(page, 260);
  await settled(page, "/");
  await expect(page.getByTestId("today-hero")).toBeVisible();
});

test("the next page comes in under the finger, and a small nudge falls back", async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: 420 }] });
  await touch("touchStart", 350);
  for (let x = 340; x >= 290; x -= 10) await touch("touchMove", x);
  const pane = page.locator('[data-pane="/explore"]');
  await expect(pane.locator("h1")).toHaveText("Games");
  await page.waitForTimeout(150);
  await touch("touchEnd");
  await settled(page, "/");
  await expect(page.getByTestId("today-hero")).toBeVisible();
});

test("quick swipes follow on each other without waiting", async ({ page }) => {
  await swipe(page, -260, { steps: 5, gap: 8 });
  await swipe(page, -260, { steps: 5, gap: 8 });
  await swipe(page, -260, { steps: 5, gap: 8 });
  await settled(page, "/leagues");
  await expect(page.getByTestId("league-summary")).toBeVisible();
});

test("scrolling down does not turn the page, and a turned page starts at its top", async ({ page }) => {
  await swipe(page, -40, { y: 600, dy: -300 });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await settled(page, "/");
  await swipe(page, -260);
  await settled(page, "/explore");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("a shelf that scrolls sideways keeps the swipe until its end", async ({ page }) => {
  await page.goto("/profile");
  const shelf = page.locator("#main *").filter({ visible: true });
  const box = await shelf.evaluateAll((els) => {
    const el = els.find((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 200);
    if (!el) return null;
    el.scrollIntoView({ block: "center" });
    el.setAttribute("data-shelf", "");
    const r = el.getBoundingClientRect();
    return { y: r.top + r.height / 2 };
  });
  expect(box).not.toBeNull();
  await swipe(page, -200, { y: box!.y });
  await expect.poll(() => page.locator("[data-shelf]").evaluate((el) => el.scrollLeft)).toBeGreaterThan(20);
  await settled(page, "/profile");
});

test("a page is ready to use straight after a turn, and tabs still work", async ({ page }) => {
  await swipe(page, -260);
  await settled(page, "/explore");
  const bar = page.getByRole("navigation", { name: "Main" }).last();
  await expect(bar.getByRole("link", { name: "Games" })).toHaveAttribute("aria-current", "page");
  await page.getByTestId("games-search").fill("outline");
  await expect(page.getByTestId("games-wall")).toBeVisible();
  await bar.getByRole("link", { name: "You" }).click();
  await settled(page, "/profile");
  await page.goBack();
  await settled(page, "/explore");
});

test("a chosen category's light gives way to the You light, and comes back after a nudge", async ({ page }) => {
  await page.goto("/explore?category=geography");
  const lit = page.locator("[data-light=geography][data-on]");
  await expect(lit).toHaveCount(1);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y: 420 }] });
  await touch("touchStart", 350);
  for (let x = 340; x >= 290; x -= 10) await touch("touchMove", x);
  await expect(page.locator('[data-pane="/profile"]')).toHaveCount(1);
  await expect(lit).toHaveCount(0);
  await page.waitForTimeout(150);
  await touch("touchEnd");
  await expect(page.locator("[data-pane]")).toHaveCount(0);
  await expect(lit).toHaveCount(1);
  await swipe(page, -260);
  await settled(page, "/profile");
  await expect(page.locator("[data-light][data-on]")).toHaveCount(0);
});
