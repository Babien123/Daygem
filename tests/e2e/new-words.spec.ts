import { expect, type Page, test } from "@playwright/test";

/** The five new Words games, each played through to the results in free play. */

async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
}
const key = (page: Page, ch: string) => page.getByTestId("keyboard").locator(`[data-key="${ch}"]`).dispatchEvent("pointerdown");

test("Ladder: climb five ladders at par", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "ladder");
  const game = page.getByTestId("ladder");
  for (let l = 0; l < 5; l++) {
    await expect(game).toHaveAttribute("data-phase", "play", { timeout: 10_000 });
    const path = (await game.getAttribute("data-path"))!.split(",");
    if (l === 0) {
      // A letter that makes no word is refused and nothing moves.
      await game.locator('[data-pos="0"]').dispatchEvent("pointerdown");
      await key(page, path[0]![0] === "X" ? "Q" : "X");
      await expect(game).toHaveAttribute("data-word", path[0]!);
      // The refused letter keeps the tile selected; tap it again to clear the selection.
      await game.locator('[data-pos="0"]').dispatchEvent("pointerdown");
      await expect(game.locator('[data-pos="0"]')).not.toHaveAttribute("data-sel", /.*/);
    }
    for (let k = 1; k < path.length; k++) {
      const pos = [...path[k]!].findIndex((c, i) => c !== path[k - 1]![i]);
      await game.locator(`[data-pos="${pos}"]`).dispatchEvent("pointerdown");
      await key(page, path[k]![pos]!);
      if (k < path.length - 1) await expect(game).toHaveAttribute("data-word", path[k]!);
    }
    await expect(game).toHaveAttribute("data-phase", "won");
    await page.getByRole("button", { name: /Next ladder|See results/ }).click();
  }
  await results(page);
});

test("Crack: three words, one guess on the way", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "crack");
  const game = page.getByTestId("crack");
  for (let w = 0; w < 3; w++) {
    await expect(game).toHaveAttribute("data-phase", "play", { timeout: 10_000 });
    const answer = (await game.getAttribute("data-answer"))!;
    if (w === 0) {
      for (const ch of "QZXQZ") await key(page, ch);
      await page.getByRole("button", { name: "Enter" }).dispatchEvent("pointerdown");
      await expect(page.getByText("Not in our word list")).toBeVisible();
      for (let k = 0; k < 5; k++) await page.getByRole("button", { name: "Delete" }).dispatchEvent("pointerdown");
      const first = answer === "HOUSE" ? "MOUSE" : "HOUSE";
      for (const ch of first) await key(page, ch);
      await page.getByRole("button", { name: "Enter" }).dispatchEvent("pointerdown");
      await expect(page.getByTestId("crack-row-0").locator("[data-mark]")).toHaveCount(5);
      await expect(page.getByTestId("keyboard")).not.toHaveAttribute("data-disabled", "true", { timeout: 3000 });
    }
    for (const ch of answer) await key(page, ch);
    await page.getByRole("button", { name: "Enter" }).dispatchEvent("pointerdown");
    await expect(game).toHaveAttribute("data-phase", "won", { timeout: 5000 });
    await page.getByRole("button", { name: /Next word|See results/ }).click();
  }
  await results(page);
});

test("Wheel: find words until the clock runs out", async ({ page }) => {
  test.setTimeout(200_000);
  await start(page, "wheel");
  const game = page.getByTestId("wheel");
  await expect(game).toHaveAttribute("data-phase", "play", { timeout: 10_000 });
  const sample = (await game.getAttribute("data-sample"))!.split(",");
  for (const w of sample.slice(0, 6)) {
    for (const ch of w) await game.locator(`[data-letter="${ch}"]`).dispatchEvent("pointerdown");
    await page.getByRole("button", { name: "Enter" }).click();
  }
  await expect(page.getByTestId("wheel-found").locator("li")).toHaveCount(6);
  await page.getByRole("button", { name: "Shuffle the letters" }).click();
  await expect(game).toHaveAttribute("data-phase", "over", { timeout: 130_000 });
  await page.getByRole("button", { name: "See results" }).click();
  await results(page);
});

test("Halves: join every pair on five boards", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "halves");
  const game = page.getByTestId("halves");
  for (let b = 0; b < 5; b++) {
    await expect(game).toHaveAttribute("data-phase", "play", { timeout: 10_000 });
    const pairs = (await game.getAttribute("data-pairs"))!.split(",").map((p) => p.split(" "));
    if (b === 0) {
      await game.locator(`[data-side="L"][data-half="${pairs[0]![0]}"]`).click();
      await game.locator(`[data-side="R"][data-half="${pairs[1]![1]}"]`).click();
      await expect(page.getByText(`${pairs[0]![0]}${pairs[1]![1]} isn't a word`)).toBeVisible();
    }
    for (const [l, r] of pairs) {
      await game.locator(`[data-side="L"][data-half="${l}"]`).click();
      await game.locator(`[data-side="R"][data-half="${r}"]`).click();
    }
    await expect(game).toHaveAttribute("data-phase", "clear");
  }
  await results(page);
});

test("Vowelless: twelve rounds, buzz then pick", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "vowelless");
  const game = page.getByTestId("vowelless");
  for (let i = 0; i < 12; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`), { timeout: 10_000 });
    await expect(game).toHaveAttribute("data-phase", "solve");
    const answer = (await game.getAttribute("data-answer"))!;
    await page.getByRole("button", { name: /Got it/ }).dispatchEvent("pointerdown");
    await expect(game).toHaveAttribute("data-phase", "pick");
    const pick = i === 1 ? game.locator(`[data-option]:not([data-option="${answer}"])`).first() : game.locator(`[data-option="${answer}"]`);
    await pick.dispatchEvent("pointerdown");
    await expect(game).toHaveAttribute("data-phase", "reveal");
  }
  await results(page);
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThan(11 * 100);
});
