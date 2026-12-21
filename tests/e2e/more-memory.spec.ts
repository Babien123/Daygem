import { expect, type Locator, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page, min = 1) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 8000 }).toBeGreaterThanOrEqual(min);
}

/** Wait for one of the phases and return it. */
async function phaseOf(game: Locator, re: RegExp, timeout = 40_000) {
  await expect(game).toHaveAttribute("data-phase", re, { timeout });
  return (await game.getAttribute("data-phase"))!;
}

/** Click the round's Next button; true when it was the last one. */
async function nextRound(page: Page, id: string) {
  const btn = page.getByTestId(`${id}-next`);
  const last = /results/i.test((await btn.textContent()) ?? "");
  await btn.click();
  return last;
}

test("Tube: answer every question, one miss on the way", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "tube");
  const game = page.getByTestId("tube");
  let asked = 0;
  for (;;) {
    const ph = await phaseOf(game, /^(ask|reveal)$/);
    if (ph === "reveal") {
      if (await nextRound(page, "tube")) break;
      continue;
    }
    const answer = (await game.getAttribute("data-answer"))!;
    if (asked === 2) {
      await page.locator(`[data-testid="tube-option"]:not([data-value="${answer}"])`).first().click();
      await expect(page.getByText("Not quite")).toBeVisible();
      await shot(page, "tube-miss", isMobile);
    } else await page.locator(`[data-testid="tube-option"][data-value="${answer}"]`).click();
    asked++;
    await phaseOf(game, /^(feedback|reveal)$/);
  }
  expect(asked).toBe(16);
  await results(page, 1500);
});

test("Spin: find every symbol after the board turns", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "spin");
  const game = page.getByTestId("spin");
  let n = 0;
  for (;;) {
    const ph = await phaseOf(game, /^(ask|done)$/);
    if (ph === "done") {
      if (await nextRound(page, "spin")) break;
      continue;
    }
    const target = await game.getAttribute("data-target");
    const before = await game.getAttribute("data-before");
    // One slip: tap where it was before the turn.
    const cell = n === 1 ? before : target;
    await page.locator(`[data-testid="spin-tile"][data-cell="${cell}"]`).click();
    if (n === 1) await expect(page.getByText("It was here")).toBeVisible();
    if (n === 4) await shot(page, "spin-find", isMobile);
    n++;
    await phaseOf(game, /^(feedback|done)$/);
  }
  expect(n).toBeGreaterThanOrEqual(20);
  await results(page, 1500);
});

test("Floorplan: put everything back, one wrong room", async ({ page, isMobile }) => {
  test.setTimeout(300_000);
  await start(page, "floorplan");
  const game = page.getByTestId("floorplan");
  await phaseOf(game, /^walk$/);
  await expect(page.getByTestId("floorplan-room").first()).toBeVisible();
  let n = 0;
  for (;;) {
    const ph = await phaseOf(game, /^(ask|done)$/, 60_000);
    if (ph === "done") {
      if (await nextRound(page, "floorplan")) break;
      continue;
    }
    const answer = Number(await game.getAttribute("data-answer"));
    const rooms = await page.getByTestId("floorplan-room").count();
    const room = n === 2 ? (answer + 1) % rooms : answer;
    await page.locator(`[data-testid="floorplan-room"][data-room="${room}"]`).click();
    if (n === 2) {
      // Exactly one room is marked wrong (the tapped one) and the real room is shown.
      await expect(game.locator('[data-testid="floorplan-room"][data-state="wrong"]')).toHaveCount(1);
      await expect(game.locator(`[data-testid="floorplan-room"][data-room="${room}"]`)).toHaveAttribute("data-state", "wrong");
      await expect(game.locator(`[data-testid="floorplan-room"][data-room="${answer}"]`)).toHaveAttribute("data-state", "answer");
      await expect(page.getByText(/It was here|where it was first/)).toBeVisible();
    }
    if (n === 5) await shot(page, "floorplan-find", isMobile);
    n++;
    await phaseOf(game, /^(feedback|done)$/);
  }
  expect(n).toBe(22);
  await results(page, 1500);
});

test("Safe: dial in every combination", async ({ page, isMobile }) => {
  test.setTimeout(300_000);
  await start(page, "safe");
  const game = page.getByTestId("safe");
  let n = 0;
  for (;;) {
    const ph = await phaseOf(game, /^(input|done)$/, 60_000);
    if (ph === "done") {
      if (n === 2) await expect(game.locator("[data-open]")).toHaveCount(1);
      if (await nextRound(page, "safe")) break;
      continue;
    }
    const target = Number(await game.getAttribute("data-target"));
    // One stop is set two ticks off on purpose: partial points, the safe stays shut.
    const goal = n === 3 ? (target + 2) % 60 : target;
    const value = Number(await game.getAttribute("data-value"));
    const up = (((goal - value) % 60) + 60) % 60;
    const steps = up <= 30 ? up : up - 60;
    if (n === 0) {
      // By hand: turn the dial with the pointer a little, then fine-tune with the buttons.
      const box = (await page.getByTestId("safe-dial").boundingBox())!;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.mouse.move(cx, cy - box.height * 0.4);
      await page.mouse.down();
      await page.mouse.move(cx + box.width * 0.4, cy, { steps: 8 });
      await page.mouse.up();
      expect(Number(await game.getAttribute("data-value"))).not.toBe(value);
    }
    for (;;) {
      const v = Number(await game.getAttribute("data-value"));
      if (v === goal) break;
      const d = (((goal - v) % 60) + 60) % 60;
      const go = d <= 30 ? d : d - 60;
      const btn = page.getByTestId(go > 0 ? "safe-plus" : "safe-minus");
      for (let i = 0; i < Math.min(Math.abs(go), 6); i++) await btn.click();
    }
    expect(Math.abs(steps)).toBeLessThanOrEqual(30);
    await expect(page.getByTestId("safe-readout")).toHaveText(String(goal).padStart(2, "0"));
    if (n === 1) await shot(page, "safe-input", isMobile);
    await page.getByTestId("safe-set").click();
    n++;
    await phaseOf(game, /^(feedback|done)$/);
  }
  expect(n).toBe(21);
  await results(page, 1500);
});
