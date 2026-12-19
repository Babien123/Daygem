import { expect, type Locator, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string, tour = false) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  // First visit: a three-step walkthrough opens over the board.
  const tips = page.getByTestId("first-time-tips");
  await expect(tips).toBeVisible();
  if (tour) {
    await expect(tips).toContainText("1 / 3");
    await tips.getByRole("button", { name: /Next/ }).click();
    await tips.getByRole("button", { name: /Next/ }).click();
    await expect(tips).toContainText("3 / 3");
    await shot(page, `${id}-tips`, false);
    await page.getByRole("button", { name: "Let's play" }).click();
  } else await tips.getByRole("button", { name: "Skip" }).click();
  await expect(tips).toBeHidden();
}

test("Turncoat: play a whole game against the computer", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "turncoat", true);
  const board = page.getByTestId("turncoat-board");
  await expect(board.locator("[data-owner='rock']")).toHaveCount(2);
  await expect(board.locator("[data-legal]")).toHaveCount(4);
  let moves = 0;
  for (let guard = 0; guard < 60; guard++) {
    await expect(board).not.toHaveAttribute("data-turn", "ai", { timeout: 8000 });
    if ((await board.getAttribute("data-turn")) === "over") break;
    const legal = board.locator("[data-legal]");
    const n = await legal.count();
    // Prefer corners and edges, like a sensible player.
    const ids = await legal.evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-cell"))));
    const corner = ids.find((i) => [0, 5, 30, 35].includes(i));
    const target = corner ?? ids[Math.floor(n / 2)]!;
    if (moves === 3) await board.locator(`[data-cell="${target}"]`).hover();
    if (moves === 3) await shot(page, "turncoat-hover", isMobile);
    await board.locator(`[data-cell="${target}"]`).click();
    moves++;
    if (moves === 6) await shot(page, "turncoat-mid", isMobile);
  }
  await expect(board).toHaveAttribute("data-turn", "over");
  const you = Number(await page.getByTestId("you-count").textContent());
  const ai = Number(await page.getByTestId("ai-count").textContent());
  expect(you + ai).toBeGreaterThan(10);
  await shot(page, "turncoat-over", isMobile);
  // Replay the game move by move, then the walkthrough link reopens the tips.
  await page.getByTestId("turncoat-replay").click();
  await expect(board).toHaveAttribute("data-replay", "true");
  await expect(page.getByTestId("turncoat-replay")).toContainText(/Move \d+ \//);
  await page.waitForTimeout(1500);
  await shot(page, "turncoat-replay", isMobile);
  await page.getByTestId("turncoat-replay").click();
  await expect(board).not.toHaveAttribute("data-replay", "true");
  await page.getByRole("button", { name: "How it works" }).click();
  await expect(page.getByTestId("first-time-tips")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /See results/ }).click();
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Fences: build until all sixteen plots are claimed", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "fences");
  const board = page.getByTestId("fences-board");
  let moves = 0;
  for (let guard = 0; guard < 60; guard++) {
    await expect(board).not.toHaveAttribute("data-turn", "ai", { timeout: 10_000 });
    if ((await board.getAttribute("data-turn")) === "over") break;
    const hits = board.locator("polygon[data-edge]");
    const n = await hits.count();
    await hits.nth((moves * 7) % n).click();
    moves++;
    if (moves === 8) await shot(page, "fences-mid", isMobile);
  }
  await expect(board).toHaveAttribute("data-turn", "over");
  const you = Number(await page.getByTestId("you-plots").textContent());
  const ai = Number(await page.getByTestId("ai-plots").textContent());
  expect(you + ai).toBe(16);
  await shot(page, "fences-over", isMobile);
  await page.getByRole("button", { name: /See results/ }).click();
  await expect(page.getByTestId("final-score")).toBeVisible();
});
