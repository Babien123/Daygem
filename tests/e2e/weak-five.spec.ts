import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
}

test("Split: hit forty signals, mirror rule included", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "split");
  const arena = page.getByTestId("split-arena");
  let sawMirror = false;
  for (let i = 0; i < 40; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await expect(arena).toHaveAttribute("data-phase", "lit", { timeout: 6000 });
    const side = await arena.getAttribute("data-side");
    const mirror = (await arena.getAttribute("data-mirror")) === "true";
    if (mirror && !sawMirror) {
      sawMirror = true;
      await shot(page, "split-mirror", isMobile);
    }
    const lanes = side === "both" ? ["left", "right"] : [mirror ? (side === "left" ? "right" : "left") : side!];
    // One deliberate wrong lane to see the miss.
    if (i === 3) lanes.splice(0, lanes.length, lanes[0] === "left" ? "right" : "left");
    for (const l of lanes) await arena.locator(`[data-lane="${l}"]`).dispatchEvent("pointerdown");
  }
  expect(sawMirror).toBe(true);
  await results(page);
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThan(39 * 20);
});

test("Exact Change: pay eight amounts with the fewest coins", async ({ page, isMobile }) => {
  await start(page, "exactchange");
  const round = page.getByTestId("exactchange-round");
  for (let i = 0; i < 8; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    const best = (await round.getAttribute("data-best"))!.split(",").map(Number);
    for (const c of best) await page.getByRole("button", { name: `Coin ${c}`, exact: true }).click();
    if (i === 0) await shot(page, "exactchange-tray", isMobile);
    await page.getByRole("button", { name: /^Pay with/ }).click();
    await expect(round).toHaveAttribute("data-result", "perfect");
    if (i === 0) await shot(page, "exactchange-perfect", isMobile);
    await page.getByRole("button", { name: /Next amount|See results/ }).click();
  }
  await results(page);
});

test("Exact Change: too much can't be paid, extra coins cost points", async ({ page }) => {
  await start(page, "exactchange");
  const round = page.getByTestId("exactchange-round");
  const amount = Number(await round.getAttribute("data-amount"));
  const fewest = Number(await round.getAttribute("data-fewest"));
  const one = page.getByRole("button", { name: "Coin 1", exact: true });
  for (let k = 0; k < amount; k++) await one.click();
  await expect(page.getByRole("button", { name: `Pay with ${amount} coins` })).toBeEnabled();
  await one.click();
  await expect(page.getByRole("button", { name: "Too much" })).toBeDisabled();
  await page.getByRole("button", { name: "Remove 1" }).last().click();
  await page.getByRole("button", { name: /^Pay with/ }).click();
  await expect(round).toHaveAttribute("data-result", amount === fewest ? "perfect" : "off");
});

test("Last Orders: serve every guest, one mistake", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "lastorders");
  const game = page.getByTestId("lastorders");
  let served = 0;
  let shotOrder = false;
  for (;;) {
    await expect(game).toHaveAttribute("data-phase", /serve|over/, { timeout: 30_000 });
    if ((await game.getAttribute("data-phase")) === "over") break;
    if (!shotOrder) shotOrder = true;
    const want = (await page.getByTestId("lastorders-guest").getAttribute("data-want"))!.split(",");
    if (served === 1) {
      // A wrong item for the second guest.
      const wrong = await page.locator(`[data-item]:not([data-item="${want[0]}"])`).first().getAttribute("data-item");
      await page.locator(`[data-item="${wrong}"]`).click();
      await shot(page, "lastorders-wrong", isMobile);
    } else for (const w of want) await page.locator(`[data-item="${w}"]`).click();
    served++;
    if (served === 1) await shot(page, "lastorders-right", isMobile);
    await expect(game).not.toHaveAttribute("data-phase", "serve");
  }
  expect(served).toBeGreaterThan(30);
  await results(page);
});

test("Tune Up: tune six notes by setting the dial", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "tuneup");
  const stage = page.getByTestId("tuneup-stage");
  await page.getByRole("button", { name: /Tap to listen/ }).click();
  for (let i = 0; i < 6; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await expect(stage).toHaveAttribute("data-phase", "tune", { timeout: 5000 });
    const answer = Number(await stage.getAttribute("data-answer"));
    await page.getByRole("slider", { name: "Tune your note" }).fill(String(i === 1 ? answer + 20 : answer));
    if (i === 0) await shot(page, "tuneup-tune", isMobile);
    await page.getByRole("button", { name: "Lock in" }).click();
    await expect(page.getByText(i === 1 ? "20 cents sharp" : "0 cents off")).toBeVisible();
    if (i < 2) await shot(page, `tuneup-reveal-${i}`, isMobile);
    await page.getByRole("button", { name: /Next note|See results/ }).click();
  }
  await results(page);
});

test("Imposter: find ten imposters and their reasons", async ({ page, isMobile }) => {
  await start(page, "imposter");
  const grid = page.getByTestId("imposter-grid");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    const answer = (await grid.getAttribute("data-answer"))!;
    const reason = (await grid.getAttribute("data-reason"))!;
    if (i === 0) await shot(page, "imposter-ask", isMobile);
    await grid.locator(`button:has(span:text-is("${answer}"))`).click();
    if (i === 0) await shot(page, "imposter-why", isMobile);
    const esc = reason.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    await page.locator("button").filter({ hasText: new RegExp(`${esc}$`) }).first().click();
    if (i === 0) await shot(page, "imposter-reveal", isMobile);
    await page.getByRole("button", { name: /Next four|See results/ }).click();
  }
  await results(page);
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThan(2000);
});
