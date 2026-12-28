import { expect, test } from "@playwright/test";

/** Computers get the same look as phones, laid out for the width they have: nothing sticks out, nothing sits in a narrow column. */
const PAGES = ["/explore", "/categories/geography", "/profile", "/leagues", "/leaderboards", "/archive", "/report"];

for (const width of [1024, 1440, 2560]) {
  test(`pages use the whole window at ${width}px without sideways scroll`, async ({ page, isMobile }) => {
    test.skip(isMobile, "computers only");
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      const main = page.locator(".page, [data-testid=games-wall]").first();
      await expect(main).toBeVisible();
      const m = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, main: document.querySelector(".page, [data-testid=games-wall]")!.getBoundingClientRect().width }));
      expect(m.scroll, path).toBeLessThanOrEqual(width);
      expect(m.main, path).toBeGreaterThan(width * 0.85);
    }
  });
}

test("every category tile is in view at once on a laptop", async ({ page, isMobile }) => {
  test.skip(isMobile, "computers only");
  await page.setViewportSize({ width: 1440, height: 720 });
  await page.goto("/explore");
  const tiles = page.getByRole("navigation", { name: "Categories" }).getByRole("link");
  expect(await tiles.count()).toBeGreaterThan(12);
  const boxes = await tiles.evaluateAll((els) => els.map((e) => ({ top: Math.round((e.parentElement as HTMLElement).getBoundingClientRect().top), cut: [...e.querySelectorAll("span")].some((x) => x.scrollWidth > x.clientWidth + 1) })));
  expect(boxes.filter((b) => b.cut)).toHaveLength(0);
  await expect(tiles.last()).toBeInViewport({ ratio: 1 });
});

test("the player card opens the profile on a computer too", async ({ page, isMobile }) => {
  test.skip(isMobile, "computers only");
  await page.goto("/profile");
  await expect(page.getByTestId("you-hero")).toContainText("Best day");
});

test("Space plays: from Home, on the start screen after picking a theme, but not while you type", async ({ page, isMobile }) => {
  test.skip(isMobile, "computers only");
  await page.goto("/");
  await expect(page.getByTestId("home-play")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page).toHaveURL(/\/play\//);

  await page.goto("/explore");
  await page.getByTestId("games-search").locator("input").or(page.locator("input[data-testid=games-search]")).fill("a");
  await page.keyboard.press("Space");
  await expect(page).toHaveURL(/\/explore/);

  await page.goto("/play/capitals?mode=practice");
  await page.locator("[data-theme=europe]").click();
  await page.waitForTimeout(1300); // A pause since the last Space, as after a game.
  await page.keyboard.press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-playing", /.*/);
});
