import { expect, type Page, test } from "@playwright/test";

/*
 * The four newest Sound & Rhythm games: Dropout, Sour Note, Groovebox and Stairs. Audio may not
 * play in a headless browser, so each game exposes what the ear would hear as data-attributes.
 */

const SHOTS = process.env.SHOTS ?? null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "phone" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  // Click until the game mounts (a slow first load may not be hydrated yet).
  await expect(async () => {
    await page.getByRole("button", { name: "Play", exact: true }).click({ timeout: 5000 });
    await expect(page.getByTestId(id)).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 90_000 });
}
const finalScore = async (page: Page) => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, ""));
const done = (page: Page) => page.getByTestId("final-score").isVisible();

test("Dropout: name the missing instrument, one slip on the way", async ({ page, isMobile }) => {
  test.setTimeout(300_000);
  await start(page, "dropout");
  const stage = page.getByTestId("dropout-stage");
  await page.getByRole("button", { name: /Tap to start the groove/ }).click();
  await expect(stage).toHaveAttribute("data-phase", /full|drop/);
  for (let round = 0; round < 10; round++) {
    if (round === 0) {
      await expect(stage).toHaveAttribute("data-phase", "drop", { timeout: 20_000 });
      await shot(page, "dropout", isMobile);
    }
    await expect(stage).toHaveAttribute("data-phase", "answer", { timeout: 25_000 });
    const answer = (await stage.getAttribute("data-answer"))!;
    let pick = answer;
    if (round === 1) {
      const all = await page.locator("[data-testid^=dropout-layer-]").evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")!.replace("dropout-layer-", "")));
      pick = all.find((l) => l !== answer)!;
    }
    await page.getByTestId(`dropout-layer-${pick}`).click();
    await expect(stage).toHaveAttribute("data-result", pick === answer ? "right" : "wrong");
    if (round === 9) break;
    await expect(stage).toHaveAttribute("data-phase", /full|drop/, { timeout: 10_000 });
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(900);
});

test("Sour Note: tap the out-of-tune note", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "sour");
  const stage = page.getByTestId("sour-stage");
  await page.getByRole("button", { name: /Tap to hear the first tune/ }).click();
  for (let round = 0; round < 10; round++) {
    await expect(stage).toHaveAttribute("data-phase", "answer", { timeout: 20_000 });
    const wrong = Number(await stage.getAttribute("data-wrong"));
    if (round === 0) {
      // The replay works and the tune lights up as it plays.
      await page.getByTestId("sour-replay").click();
      await expect(stage).toHaveAttribute("data-phase", "play");
      await page.waitForTimeout(1500);
      await shot(page, "sour", isMobile);
      await expect(stage).toHaveAttribute("data-phase", "answer", { timeout: 20_000 });
    }
    const pick = round === 2 ? (wrong === 1 ? 2 : 1) : wrong;
    await page.getByTestId(`sour-note-${pick}`).click();
    await expect(stage).toHaveAttribute("data-result", pick === wrong ? "right" : "wrong");
    if (round === 9) break;
    await expect(stage).toHaveAttribute("data-phase", "play", { timeout: 10_000 });
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(800);
});

test("Groovebox: rebuild each loop on the grid", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "groovebox");
  const stage = page.getByTestId("groovebox-stage");
  await page.getByRole("button", { name: /Tap to hear the first loop/ }).click();
  for (let round = 0; round < 6; round++) {
    await expect(stage).toHaveAttribute("data-heard", "true", { timeout: 20_000 });
    const pattern = (await stage.getAttribute("data-pattern"))!;
    const cells = pattern.split(";").flatMap((part) => {
      const [row, steps] = part.split(":");
      return steps!.split(",").filter(Boolean).map((st) => `${row}-${st}`);
    });
    // Round 1: leave one hit out and add a wrong one.
    const extra = [...Array(8).keys()].map((st) => `kick-${st}`).find((c) => !cells.includes(c))!;
    const play = round === 1 ? [...cells.slice(1), extra] : cells;
    for (const c of play) await page.getByTestId(`groovebox-cell-${c}`).click();
    if (round === 3) {
      await page.getByTestId("groovebox-mine").click();
      await expect(stage).toHaveAttribute("data-playing", "mine");
      await page.waitForTimeout(700);
      await shot(page, "groovebox", isMobile);
    }
    await page.getByTestId("groovebox-check").click();
    await expect(stage).toHaveAttribute("data-phase", "result");
    await expect(stage).toHaveAttribute("data-result", round === 1 ? /close|miss/ : "perfect");
    await page.getByTestId("groovebox-next").click();
    if (round < 5) await expect(stage).toHaveAttribute("data-phase", "build");
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(600);
});

test("Stairs: sort the notes low to high, by dragging and by keys", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "stairs");
  const stage = page.getByTestId("stairs-stage");
  await page.getByRole("button", { name: /Tap to hear the notes/ }).click();
  for (let round = 0; round < 7; round++) {
    await expect(stage).toHaveAttribute("data-phase", "sort");
    const answer = (await stage.getAttribute("data-answer"))!.split(",");
    for (let i = 0; i < answer.length; i++) {
      const order = (await stage.getAttribute("data-order"))!.split(",");
      const from = order.indexOf(answer[i]!);
      if (from === i) continue;
      const tile = page.getByTestId(`stairs-tile-${answer[i]}`);
      if (round === 0) {
        // Drag: pick the tile up and carry it to slot i.
        const box = (await tile.boundingBox())!;
        const row = (await page.getByTestId(`stairs-tile-${order[i]}`).boundingBox())!;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(row.x + row.width / 2, box.y + box.height / 2, { steps: 8 });
        await page.mouse.up();
      } else {
        await tile.focus();
        for (let k = 0; k < from - i; k++) await page.keyboard.press("ArrowLeft");
      }
      await expect.poll(async () => (await stage.getAttribute("data-order"))!.split(",").indexOf(answer[i]!)).toBe(i);
    }
    if (round === 2) await shot(page, "stairs", isMobile);
    await page.getByTestId("stairs-check").click();
    await expect(stage).toHaveAttribute("data-result", "perfect");
    await expect(stage).toHaveAttribute("data-phase", "result", { timeout: 5000 });
    await page.getByTestId("stairs-next").click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(900);
  expect(await done(page)).toBe(true);
});
