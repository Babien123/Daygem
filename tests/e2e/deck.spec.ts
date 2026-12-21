import { expect, test } from "@playwright/test";
import { GAME_TITLE, goToASimpleDailyDay, playSimpleDaily } from "./simple-daily";

/** Today's games as a deck of cards on the home page: a pile on phones, a fan on wider screens. */

test("the deck shows today's games, and the top card plays the next one", async ({ page }) => {
  await page.goto("/");
  const deck = page.getByTestId("daily-deck");
  await expect(deck).toBeVisible();
  await expect(deck).toHaveAttribute("aria-roledescription", "card stack");
  const cards = deck.locator('[data-testid^="daily-card-"]');
  await expect(cards).toHaveCount(3);
  // Every card says what it is, its state and its place in the set.
  await expect(cards.first()).toHaveAttribute("aria-label", /, not played, 1 of 3$/);
  const play = deck.locator('a[href*="?mode=daily"]').first();
  await expect(play).toHaveAccessibleName(/^Play /);
  const box = await play.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
  // The page says it is dark itself, so phone browsers don't darken it a second time.
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute("content", "dark");
  // No sideways scrolling, whatever the width.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("phone: arrow keys, a tap on a card behind and a swipe all browse the pile", async ({ page, isMobile }) => {
  test.skip(!isMobile, "the pile is the phone layout");
  await page.goto("/");
  const deck = page.getByTestId("daily-deck");
  await expect(deck).toHaveAttribute("data-layout", "stack");
  const top = () => deck.locator('[data-pos="0"]').getAttribute("data-testid");
  const first = await top();

  // The important things sit above the tab bar without scrolling.
  const playBox = (await deck.locator('[data-pos="0"] a[href*="?mode=daily"]').boundingBox())!;
  const tabBar = (await page.getByRole("navigation").last().boundingBox())!;
  expect(playBox.y + playBox.height).toBeLessThanOrEqual(tabBar.y);

  await deck.locator('[data-pos="0"] a[href*="?mode=daily"]').focus();
  await page.keyboard.press("ArrowRight");
  const second = await top();
  expect(second).not.toBe(first);
  await page.keyboard.press("ArrowLeft");
  expect(await top()).toBe(first);

  // A card behind is one button: tapping it brings that card up.
  // Only its bottom edge sticks out from under the pile, so that is where the tap lands.
  const behind = (await deck.locator('[data-pos="2"]').boundingBox())!;
  await page.mouse.click(behind.x + behind.width / 2, behind.y + behind.height - 12);
  await expect.poll(top).not.toBe(first);

  // Swipe the top card away: the next one comes up.
  const before = await top();
  const card = (await deck.locator('[data-pos="0"]').boundingBox())!;
  await page.mouse.move(card.x + card.width / 2, card.y + 80);
  await page.mouse.down();
  await page.mouse.move(card.x + card.width / 2 - 60, card.y + 84, { steps: 4 });
  await page.mouse.move(card.x + card.width / 2 - 220, card.y + 90, { steps: 6 });
  await page.mouse.up();
  await expect.poll(top).not.toBe(before);
  // The swipe didn't start the game.
  await expect(page).toHaveURL(/\/$/);
});

test("coming back from a game turns its card over once and drops a shard in the socket", async ({ page }) => {
  const { game } = await goToASimpleDailyDay(page);
  await playSimpleDaily(page, game);
  await expect(page.getByTestId("rank-view")).toBeVisible();

  await page.goto("/");
  const deck = page.getByTestId("daily-deck");
  const card = deck.getByTestId(`daily-card-${game}`);
  // The welcome-back moment holds the card on top, then lets go.
  await expect(deck).not.toHaveAttribute("data-holding", "true", { timeout: 6000 });
  await expect(card).toHaveAttribute("data-state", "done");
  await expect(card).toHaveAttribute("data-down", "true");
  await expect(card).toHaveAttribute("aria-label", new RegExp(`^${GAME_TITLE[game]}, .*done, [\\d,]+ points`));
  await expect(page.getByTestId("home-gem")).toContainText("1 of 3 shards");
  // The next unplayed game is the one offered now.
  await expect(deck.locator('a[href*="?mode=daily"]').filter({ hasNotText: "Play again" }).first()).not.toHaveAttribute("href", new RegExp(`/${game}\\?`));

  // It doesn't play again on the next visit.
  await page.reload();
  await expect(page.getByTestId("daily-deck")).toBeVisible();
  await page.waitForTimeout(400);
  await expect(page.getByTestId("daily-deck")).not.toHaveAttribute("data-holding", "true");
});

test("results lead with the place, in words", async ({ page }) => {
  const { game } = await goToASimpleDailyDay(page);
  await playSimpleDaily(page, game);
  const place = page.getByTestId("place");
  // Without a server board the league stands in; either way it's an ordinal place with who it is out of.
  await expect(place).toContainText(/\d+(st|nd|rd|th) place/, { timeout: 8000 });
  await expect(page.getByTestId("place-sub")).toContainText(/out of \d+ players|first player/);
  await expect(page.getByTestId("next-daily").or(page.getByRole("link", { name: "Back to today" }).first())).toBeVisible();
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

test("the home shows this week's gems, and yesterday's set as the last card of the pile", async ({ page, isMobile }) => {
  const { day, game } = await goToASimpleDailyDay(page);
  await playSimpleDaily(page, game);
  const score = Number(await page.getByTestId("final-score").getAttribute("data-score"));

  await page.goto("/");
  const week = page.getByTestId("week-gems");
  await expect(week).toBeVisible();
  await expect(week).toHaveAccessibleName(/This week: \d of 7 gems collected/);
  // Nothing of yesterday's on the day itself (nothing was played the day before).
  await expect(page.getByTestId("deck-yesterday")).toHaveCount(0);

  // The next day, that set is yesterday's.
  const next = new Date(day);
  next.setDate(next.getDate() + 1);
  await page.clock.setFixedTime(next);
  await page.goto("/");
  await expect(page.getByTestId("daily-deck")).toBeVisible();
  if (!isMobile) return; // the pile is the phone layout
  const yesterday = page.getByTestId("deck-yesterday");
  await expect(yesterday).toHaveAttribute("aria-label", /^Yesterday, Daily Set number \d+: [\d,]+ points in 1 of 3 games$/);
  // It lies at the bottom; a tap on its edge brings it up.
  await expect(yesterday).toHaveAttribute("data-pos", "3");
  const box = (await yesterday.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 10);
  await expect(yesterday).toHaveAttribute("data-pos", "0");
  const card = page.getByTestId("yesterday-card");
  await expect(card).toContainText(GAME_TITLE[game]);
  await expect(card).toContainText(score.toLocaleString("en-US"));
  await expect(card).toContainText("Not played");
  // Today's three are still three.
  await expect(page.getByTestId("daily-deck").locator('[data-testid^="daily-card-"]')).toHaveCount(3);
});
