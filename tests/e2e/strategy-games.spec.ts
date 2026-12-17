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

test("Outpost: build a town over ten turns and compare with the best plan", async ({ page, isMobile }) => {
  await start(page, "outpost");
  const offers = page.getByTestId("outpost-offers");
  await page.getByRole("button", { name: /Hints off/ }).click();
  await expect(offers.getByText(/by the end vs trading/).first()).toBeVisible();
  for (let t = 0; t < 10; t++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${t + 1} /`));
    const cards = offers.locator("button:not([disabled])");
    // Prefer something to build over trading; the dearest affordable building.
    const n = await cards.count();
    await cards.nth(n > 1 ? n - 2 : 0).click();
    if (t === 2) {
      // Undo is free mid-game.
      await page.getByRole("button", { name: /Undo/ }).click();
      await expect(page.getByTestId("round")).toHaveText(/^3 \//);
      await offers.locator("button:not([disabled])").first().click();
    }
    if (t === 4) await shot(page, "outpost-mid", isMobile);
  }
  const summary = page.getByTestId("outpost-summary");
  await expect(summary).toBeVisible();
  const gold = Number(await page.getByTestId("running-score").textContent());
  const best = Number(await page.getByTestId("outpost-best").textContent());
  expect(best).toBeGreaterThanOrEqual(gold);
  await shot(page, "outpost-over", isMobile);
  await page.getByRole("button", { name: /See results/ }).click();
  await expect(page.getByTestId("final-score")).toBeVisible();
});

/** Squares with no tower on them yet, so a "build" tap never lands on an earlier tower. */
async function emptyCells(board: Locator) {
  return board.evaluate((el) => {
    const taken = new Set([...el.querySelectorAll("[data-at]")].map((t) => t.getAttribute("data-at")));
    return [...el.querySelectorAll("[data-cell]")].map((e) => e.getAttribute("data-cell")!).filter((c) => !taken.has(c)).map(Number);
  });
}

test("Siege: eight waves, one move each", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "siege");
  const board = page.getByTestId("siege-board");
  for (let w = 0; w < 8; w++) {
    await expect(board).toHaveAttribute("data-phase", /plan|over/, { timeout: 30_000 });
    if ((await board.getAttribute("data-phase")) === "over") break;
    // Build beside the road; on later waves upgrade the first tower.
    if (w < 5) {
      const free = await emptyCells(board);
      await board.locator(`[data-cell="${free[(w * 11 + 7) % free.length]}"]`).dispatchEvent("click");
      await page.getByRole("button", { name: /Archer|Cannon|Frost/ }).nth(w % 3).click();
    } else {
      const at = await board.locator("[data-tower]").nth(w - 5).getAttribute("data-at");
      await board.locator(`[data-cell="${at}"]`).dispatchEvent("click");
      const up = page.getByRole("button", { name: /Upgrade to level/ });
      if (await up.isVisible()) await up.click();
      else {
        const free = await emptyCells(board);
        await board.locator(`[data-cell="${free[w]}"]`).dispatchEvent("click");
        await page.getByRole("button", { name: /Archer/ }).click();
      }
    }
    if (w === 2) await shot(page, "siege-plan", isMobile);
    await page.getByRole("button", { name: /Send wave/ }).click();
    await expect(board).toHaveAttribute("data-phase", "wave");
    if (w === 3) {
      await page.waitForTimeout(1200);
      await shot(page, "siege-wave", isMobile);
      const ff = page.getByRole("button", { name: /Fast forward/ });
      if (await ff.isVisible()) await ff.click();
    }
  }
  await expect(board).toHaveAttribute("data-phase", "over", { timeout: 30_000 });
  await shot(page, "siege-over", isMobile);
  await page.getByRole("button", { name: /See results/ }).click();
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Auction: bid on eight lots against three rivals", async ({ page, isMobile }) => {
  await start(page, "auction");
  for (let i = 0; i < 8; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    if (i % 3 === 0) await page.getByRole("button", { name: /Fair share/ }).click();
    else if (i === 7) await page.getByRole("button", { name: /All in/ }).click();
    else await page.getByRole("button", { name: "Raise bid" }).click();
    const bid = Number(await page.getByTestId("auction-bid").locator(".num").textContent());
    if (i === 1) await shot(page, "auction-bid", isMobile);
    await page.getByRole("button", { name: /^(Bid \d+|Pass)$/ }).click();
    await expect(page.getByTestId("seat-0").getByText(String(bid), { exact: true }).first()).toBeVisible();
    if (i === 1) await shot(page, "auction-reveal", isMobile);
    await page.getByRole("button", { name: /Next lot|Final standings/ }).click();
  }
  await expect(page.getByTestId("auction-final")).toBeVisible();
  await expect(page.getByTestId("auction-final").locator("> div")).toHaveCount(4);
  await shot(page, "auction-over", isMobile);
  await page.getByRole("button", { name: /See results/ }).click();
  await expect(page.getByTestId("final-score")).toBeVisible();
});
