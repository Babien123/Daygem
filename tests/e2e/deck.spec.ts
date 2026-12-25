import { expect, test } from "@playwright/test";
import { goToASimpleDailyDay, playSimpleDaily } from "./simple-daily";

/** Today's games as tall posters on the home page: a row to swipe, the one in the middle is in focus. */

test("home shows today's three as posters, and the one in focus plays", async ({ page, isMobile }) => {
  await page.goto("/");
  const home = page.getByTestId("today-hero");
  const stage = home.getByRole("group", { name: "Games" });
  await expect(stage.locator('a[href*="?mode=daily"]')).toHaveCount(3);
  const focus = stage.locator("a[data-focus]");
  await expect(focus).toHaveAccessibleName(/^Play /);
  await expect(focus).toHaveAttribute("href", /\?mode=daily$/);
  const play = page.getByTestId("home-play");
  await expect(play).toHaveAttribute("href", (await focus.getAttribute("href"))!);
  const box = (await play.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  if (isMobile) {
    // The way in sits above the tab bar without scrolling.
    const tabBar = (await page.getByRole("navigation").last().boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(tabBar.y);
  }
  // The page says it is dark itself, so phone browsers don't darken it a second time.
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "dark");
  // No sideways scrolling, whatever the width.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("arrow keys and a tap on another cover move the focus, and only the poster in focus starts a game", async ({ page, isMobile }) => {
  await page.goto("/");
  const stage = page.getByTestId("today-hero").getByRole("group", { name: "Games" });
  const focused = () => stage.locator("a[data-focus]").getAttribute("data-game");
  const first = await focused();
  await stage.locator("a[data-focus]").focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(focused).not.toBe(first);
  const second = await focused();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(focused).toBe(first);

  if (isMobile) {
    // Phones: today's three stand side by side; a tap on another one chooses it, and Play names it.
    const other = stage.locator(`a[data-today][data-game="${second}"]`);
    await other.click();
    await expect.poll(focused).toBe(second);
    await expect(page.getByTestId("home-play")).toContainText((await other.locator("b").first().textContent())!);
  } else {
    // A small tile brings its game next to the name; the title follows.
    const tile = page.getByTestId("home-rail").getByRole("button").nth(1);
    await tile.click();
    await expect.poll(focused).toBe(second);
    await expect(tile).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("today-hero").getByRole("heading", { level: 1 })).toHaveText((await tile.getAttribute("aria-label"))!);
  }
  // None of that started a game.
  await expect(page).toHaveURL(/\/$/);
  await page.getByTestId("home-play").click();
  await expect(page).toHaveURL(new RegExp(`/play/${second}\\?mode=daily$`));
});

test("coming back from a daily: it is marked done, a shard is in, and the next game is in focus", async ({ page }) => {
  const { game } = await goToASimpleDailyDay(page);
  await playSimpleDaily(page, game);
  await expect(page.getByTestId("rank-view")).toBeVisible();

  await page.goto("/");
  const stage = page.getByTestId("today-hero").getByRole("group", { name: "Games" });
  await expect(stage.locator(`a[data-game="${game}"]`)).toContainText("Done");
  await expect(page.getByTestId("home-gem")).toContainText("1 of 3 pieces");
  // The next unplayed daily is the one offered now.
  const focus = stage.locator("a[data-focus]");
  await expect(focus).toHaveAttribute("href", /\?mode=daily$/);
  await expect(focus).not.toHaveAttribute("data-game", game);
  await expect(page.getByTestId("home-play")).toHaveText(/^Play (?!again)/);
});

test("results lead with the place, in words", async ({ page }) => {
  const { game } = await goToASimpleDailyDay(page);
  await playSimpleDaily(page, game);
  const place = page.getByTestId("place");
  // Without a server board the league stands in; either way it's an ordinal place with who it is out of.
  await expect(place).toContainText(/\d+(st|nd|rd|th) place/, { timeout: 8000 });
  await expect(page.getByTestId("place-sub")).toContainText(/out of \d+ players|first player/);
  await expect(page.getByTestId("next-daily").or(page.getByRole("link", { name: "Back to today" })).first()).toBeVisible();
});

test("a friend's score for the same daily shows on the results", async ({ page }) => {
  const { game } = await goToASimpleDailyDay(page);
  const puzzle = Number((await page.getByText(/No\. \d+/).first().textContent())!.match(/No\. (\d+)/)![1]);
  await page.evaluate(
    ([puzzle, game]) => localStorage.setItem("ff:v1:player", JSON.stringify({ id: "me-e2e", name: "", friends: [{ id: "f-mira", name: "Mira", at: new Date().toISOString(), days: { [puzzle as number]: { [game as string]: 1_000_000 } } }], leagues: [], seen: [] })),
    [puzzle, game] as const,
  );
  await playSimpleDaily(page, game);
  const friends = page.getByTestId("place-friends");
  await expect(friends).toBeVisible({ timeout: 10_000 });
  await expect(friends).toContainText("Mira is ahead of you");
  await expect(friends.getByRole("listitem")).toHaveCount(1);
});
