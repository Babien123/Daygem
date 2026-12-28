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
