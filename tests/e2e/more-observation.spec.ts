import { expect, type Locator, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ?? null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "phone" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page, min = 1) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
}
/** Wait for round `r` to be in play; returns the game root. */
async function roundIn(game: Locator, r: number) {
  await expect(game).toHaveAttribute("data-round", String(r), { timeout: 20_000 });
  await expect(game).toHaveAttribute("data-phase", "play", { timeout: 20_000 });
}

test("Tangle: follow eight knots, miss one", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "tangle");
  const game = page.getByTestId("tangle");
  for (let r = 0; r < 8; r++) {
    await roundIn(game, r);
    if (r === 5) await shot(page, "tangle", isMobile);
    const answer = Number(await game.getAttribute("data-answer"));
    const n = await page.getByTestId("tangle-end").count();
    const pick = r === 2 ? (answer + 1) % n : answer;
    await page.locator(`[data-testid="tangle-end"][data-slot="${pick}"]`).click();
    await expect(game).toHaveAttribute("data-phase", "reveal");
  }
  await results(page, 7 * 100);
});

test("Suspect: pick out eight suspects, accuse one wrong person", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "suspect");
  const game = page.getByTestId("suspect");
  for (let r = 0; r < 8; r++) {
    await roundIn(game, r);
    if (r === 6) await shot(page, "suspect", isMobile);
    const answer = Number(await game.getAttribute("data-answer"));
    const pick = r === 1 ? (answer + 1) % 12 : answer;
    await page.locator(`[data-testid="suspect-person"][data-i="${pick}"]`).click();
    await expect(game).toHaveAttribute("data-phase", "reveal");
  }
  await results(page, 7 * 100);
});

test("Stargaze: find seven constellations, fall for one decoy", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "stargaze");
  const game = page.getByTestId("stargaze");
  const sky = page.getByTestId("stargaze-sky");
  for (let r = 0; r < 7; r++) {
    await roundIn(game, r);
    if (r === 4) await shot(page, "stargaze", isMobile);
    let x = Number(await game.getAttribute("data-cx"));
    let y = Number(await game.getAttribute("data-cy"));
    if (r === 3) [x, y] = (await game.getAttribute("data-decoy"))!.split(",").map(Number) as [number, number];
    const box = (await sky.boundingBox())!;
    await page.mouse.click(box.x + (x / 100) * box.width, box.y + (y / 100) * box.height);
    await expect(game).toHaveAttribute("data-phase", "reveal");
    if (r === 3) await expect(page.getByText(/wrong patch of sky/)).toBeVisible();
  }
  await results(page, 6 * 100);
});

test("Kaleido: find eight misfit tiles, tap one that fits", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "kaleido");
  const game = page.getByTestId("kaleido");
  for (let r = 0; r < 8; r++) {
    await roundIn(game, r);
    if (r === 5) await shot(page, "kaleido", isMobile);
    const answer = Number(await game.getAttribute("data-answer"));
    const pick = r === 4 ? (answer === 0 ? 1 : 0) : answer;
    await page.locator(`[data-testid="kaleido-tile"][data-i="${pick}"]`).click();
    await expect(game).toHaveAttribute("data-phase", "reveal");
    if (r === 4) await expect(page.getByText(/the odd one was/)).toBeVisible();
  }
  await results(page, 7 * 100);
});

test("Shadow: match eight shadows, one by keyboard, one wrong", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "shadow");
  const game = page.getByTestId("shadow");
  for (let r = 0; r < 8; r++) {
    await roundIn(game, r);
    if (r === 4) await shot(page, "shadow", isMobile);
    const answer = Number(await game.getAttribute("data-answer"));
    if (r === 1 && !isMobile) await page.keyboard.press(String(answer + 1));
    else await page.locator(`[data-testid="shadow-option"][data-i="${r === 3 ? (answer + 1) % 4 : answer}"]`).click();
    await expect(game).toHaveAttribute("data-phase", "reveal");
    if (r === 3) await expect(page.locator('[data-testid="shadow-option"][data-state="picked"]')).toContainText(/one part/);
  }
  await results(page, 7 * 100);
});
