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
  await expect(page.locator("[data-pane][data-live]")).toHaveCount(0);
  await expect(page.locator("#main")).not.toHaveAttribute("style", /opacity/);
  await expect(page.locator("#main")).not.toHaveAttribute("style", /transform/);
};

// The config turns the pages in advance off for the other tests. Here they are what is tested.
test.use({ storageState: { cookies: [], origins: [] } });
/** Knows about swiping already, so no nudge comes in between. */
const swiper = (page: Page) => page.addInitScript(() => localStorage.setItem("daygem:swiped", "1"));

test.beforeEach(async ({ page, isMobile }, info) => {
  test.skip(!isMobile, "phones only");
  if (!info.title.includes("nudge at first")) await swiper(page);
  await page.goto("/");
  await expect(page.locator("#main").getByTestId("today-hero")).toBeVisible();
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
  await expect(page.locator("#main").getByTestId("today-hero")).toBeVisible();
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
  await expect(page.locator("#main").getByTestId("today-hero")).toBeVisible();
});

test("quick swipes follow on each other without waiting", async ({ page }) => {
  await swipe(page, -260, { steps: 5, gap: 8 });
  await swipe(page, -260, { steps: 5, gap: 8 });
  await swipe(page, -260, { steps: 5, gap: 8 });
  await settled(page, "/leagues");
  await expect(page.locator("#main").getByTestId("league-summary")).toBeVisible();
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
  const parts = page.locator("#main *").filter({ visible: true });
  // The shelves are filled a moment after the page is there, so look until one is.
  let y: number | null = null;
  await expect
    .poll(async () => {
      y = await parts.evaluateAll((els) => {
        const el = els.find((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 200);
        if (!el) return null;
        el.scrollIntoView({ block: "center" });
        el.setAttribute("data-shelf", "");
        const r = el.getBoundingClientRect();
        return r.top + r.height / 2;
      });
      return y;
    })
    .not.toBeNull();
  await swipe(page, -200, { y: y! });
  await expect.poll(() => page.locator("[data-shelf]").evaluate((el) => el.scrollLeft)).toBeGreaterThan(20);
  await settled(page, "/profile");
});

test("a page is ready to use straight after a turn, and tabs still work", async ({ page }) => {
  await swipe(page, -260);
  await settled(page, "/explore");
  const bar = page.getByRole("navigation", { name: "Main" }).last();
  await expect(bar.getByRole("link", { name: "Games" })).toHaveAttribute("aria-current", "page");
  await page.locator("#main").getByTestId("games-search").fill("outline");
  await expect(page.locator("#main").getByTestId("games-wall")).toBeVisible();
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
  await expect(page.locator("[data-pane][data-live]")).toHaveCount(0);
  await expect(lit).toHaveCount(1);
  await swipe(page, -260);
  await settled(page, "/profile");
  await expect(page.locator("[data-light][data-on]")).toHaveCount(0);
});

test("once the pages lie ready, swiping needs no network", async ({ page, context }) => {
  await expect(page.locator("[data-pane] h1")).toHaveCount(5, { timeout: 15_000 });
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  for (const path of ["/explore", "/profile", "/leagues", "/leaderboards"]) {
    await swipe(page, -260);
    await settled(page, path);
  }
  await expect(page.locator("#main h1")).toHaveText("Leaderboards");
});

test("a page comes back where you left it, category and all", async ({ page }) => {
  await swipe(page, -260);
  await settled(page, "/explore");
  await page.locator('#main a[href="/explore?category=words"]').click();
  await expect(page).toHaveURL(/category=words$/);
  await page.evaluate(() => window.scrollTo(0, 300));
  await swipe(page, -260);
  await settled(page, "/profile");
  await swipe(page, 260);
  await settled(page, "/explore?category=words".replace("?", "\\?"));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300);
  await expect(page.locator("#main").getByRole("heading", { level: 2 }).first()).toBeVisible();
  // A tapped tab starts afresh.
  await page.getByRole("navigation", { name: "Main" }).last().getByRole("link", { name: "Home" }).click();
  await settled(page, "/");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("a nudge at first, once: the page beside peeks in", async ({ page }) => {
  const peek = () => page.locator('[data-pane="/explore"]').evaluate((el) => el.getBoundingClientRect().left < window.innerWidth - 20);
  await expect(page.locator('[data-pane="/explore"]')).toHaveCount(1, { timeout: 15_000 });
  await expect.poll(peek, { intervals: [50] }).toBe(true);
  await settled(page, "/");
  await page.reload();
  await expect(page.locator('[data-pane="/explore"]')).toHaveCount(1, { timeout: 15_000 });
  await page.waitForTimeout(2500);
  await expect(page.locator("[data-pane][data-live]")).toHaveCount(0);
});

test("Games draws more covers as you scroll, down to the last one", async ({ page }) => {
  await page.goto("/explore");
  const cards = page.locator("#main a[data-live]");
  await expect.poll(() => cards.count()).toBeLessThan(120);
  await expect(async () => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    expect(await cards.count()).toBeGreaterThan(200);
  }).toPass({ timeout: 10_000 });
});
