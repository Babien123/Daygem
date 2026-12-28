import { expect, test } from "@playwright/test";

/*
 * What every game gets from the shared play view (src/components/play), tried on a quiz, a board, a map and an
 * arcade game. How the games themselves look is not something a test can judge; docs/play-view.md says what to look at.
 */
for (const id of ["outline", "sumup", "zoomout", "bounce"]) {
  test(`play view, ${id}: one screen, light all over it, and nothing held once it has landed`, async ({ page }) => {
    await page.addInitScript((id) => localStorage.setItem(`daygem:tips:${id}`, "1"), id);
    await page.goto(`/play/${id}?mode=practice`);
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect(page.getByRole("link", { name: "Quit game" })).toBeVisible({ timeout: 15_000 });

    // The page is the game and nothing else: no site bar, and nothing to scroll to.
    await expect(page.getByRole("banner")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0);

    // The specks of light rise all over the room.
    const across = await page.locator('[class*="speck"]').evaluateAll((specks) => specks.map((el) => el.getBoundingClientRect().left / window.innerWidth));
    expect(Math.min(...across)).toBeLessThan(0.2);
    expect(Math.max(...across)).toBeGreaterThan(0.8);

    // A finished animation that still holds its piece costs a layer in every frame (scripts/let-go.mjs).
    const held = () => page.evaluate(() => document.getAnimations().flatMap((a) => (a instanceof CSSAnimation && a.playState === "finished" ? [a.animationName] : [])));
    await expect.poll(held).toEqual([]);
  });
}
