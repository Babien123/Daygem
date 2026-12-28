import { expect, type Page, test } from "@playwright/test";

/*
 * What every game gets from the shared play view (src/components/play), tried on a quiz, a board, a map and an
 * arcade game. How the games themselves look is not something a test can judge; docs/play-view.md says what to look at.
 */
const start = async (page: Page, id: string) => {
  await page.addInitScript((id) => localStorage.setItem(`daygem:tips:${id}`, "1"), id);
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByRole("link", { name: "Quit game" })).toBeVisible({ timeout: 15_000 });
};
const tooLong = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);

for (const id of ["outline", "sumup", "zoomout", "bounce"]) {
  test(`play view, ${id}: one screen, light all over it, and nothing held once it has landed`, async ({ page }) => {
    await start(page, id);

    // The page is the game and nothing else: no site bar, and nothing to scroll to.
    await expect(page.getByRole("banner")).toBeHidden();
    expect(await tooLong(page)).toBeLessThanOrEqual(0);

    // The specks of light rise all over the room.
    const across = await page.locator('[class*="speck"]').evaluateAll((specks) => specks.map((el) => el.getBoundingClientRect().left / window.innerWidth));
    expect(Math.min(...across)).toBeLessThan(0.2);
    expect(Math.max(...across)).toBeGreaterThan(0.8);

    // A finished animation that still holds its piece costs a layer in every frame (scripts/let-go.mjs).
    const held = () => page.evaluate(() => document.getAnimations().flatMap((a) => (a instanceof CSSAnimation && a.playState === "finished" ? [a.animationName] : [])));
    await expect.poll(held).toEqual([]);
  });
}

/** The answers lie under the board, not over it, and the page is long enough for both. */
const expectApart = async (page: Page) => {
  const board = (await page.locator('[class*="_stage"]').first().boundingBox())!;
  const answer = (await page.getByRole("button", { name: "Night" }).boundingBox())!;
  expect(answer.y).toBeGreaterThanOrEqual(board.y + board.height);
  expect(await tooLong(page)).toBeGreaterThan(0);
};

test("play view: on a phone held sideways the page grows, and no answer lies over the board", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 360 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, "daylight");
  await expectApart(page);
});

test("play view: a game that turns out to need more room than the window has gets it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, "daylight");
  expect(await tooLong(page)).toBeLessThanOrEqual(0);
  // Answers much taller than drawn, as with very large letters. PlayFloor looks when something in the game changes.
  await page.addStyleTag({ content: 'main button[class*="_option"] { min-height: 80vh !important; }' });
  await page.locator("[data-floor] > *").evaluate((game) => game.append(document.createElement("i")));
  await expect.poll(() => tooLong(page)).toBeGreaterThan(0);
  await expectApart(page);
});

/** Sum Up on a day of our choosing, with one right answer given. Says whether anything burst in the sky. */
const rightAnswerOn = async (page: Page, day: Date) => {
  await page.clock.setFixedTime(day);
  await start(page, "sumup");
  const sky = page.getByTestId("fireworks");
  // Watched from the start: a burst is gone after a second or so.
  await sky.evaluate((el) => new MutationObserver(() => el.querySelector("canvas") && el.setAttribute("data-burst", "")).observe(el, { childList: true }));
  await page.waitForLoadState("networkidle");
  const target = Number(await page.getByTestId("sumup-target").locator("span").nth(1).textContent());
  const tiles = page.getByTestId("sumup-grid").locator("button");
  const values = await tiles.evaluateAll((els) => els.map((el) => Number(el.getAttribute("data-value"))));
  const addUp = (from: number, left: number): number[] | null => {
    if (left === 0) return [];
    for (let i = from; i < values.length; i++) {
      const rest = values[i]! <= left ? addUp(i + 1, left - values[i]!) : null;
      if (rest) return [i, ...rest];
    }
    return null;
  };
  for (const i of addUp(0, target)!) await tiles.nth(i).dispatchEvent("pointerdown");
  await expect(page.locator('[class*="bloom"][data-tone="good"]')).toBeAttached(); // the room has answered
  return sky;
};

test("New Year's Eve: a right answer sends up fireworks, which clear away again", async ({ page }) => {
  const sky = await rightAnswerOn(page, new Date(2026, 11, 31, 20, 0));
  await expect(sky).toHaveAttribute("data-burst", "");
  await expect(sky.locator("canvas")).toHaveCount(0);
});

test("the day before New Year's Eve there are no fireworks", async ({ page }) => {
  await expect(await rightAnswerOn(page, new Date(2026, 11, 30, 20, 0))).not.toHaveAttribute("data-burst");
});
