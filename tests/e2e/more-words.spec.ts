import { expect, type Page, test } from "@playwright/test";

async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  // Retry the click in case it landed before hydration.
  await expect(async () => {
    const play = page.getByRole("button", { name: "Play", exact: true });
    if (await play.isVisible()) await play.click({ timeout: 5000 });
    await expect(page.getByTestId(id)).toBeVisible({ timeout: 5000 });
  }).toPass({ timeout: 90_000 });
}
async function results(page: Page, min = 1) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 20_000 });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
}

test("Chain: link words until the clock runs out", async ({ page }) => {
  test.setTimeout(200_000);
  await start(page, "chain");
  const game = page.getByTestId("chain");
  // A wrong start first.
  await page.keyboard.type("QQQ");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Not in our word list")).toBeVisible();
  let links = 0;
  while ((await game.getAttribute("data-phase")) === "play" && links < 12) {
    const sample = (await game.getAttribute("data-sample"))!;
    if (!sample) break;
    await page.keyboard.type(sample.slice(2));
    await page.keyboard.press("Enter");
    await page.waitForTimeout(250);
    links++;
  }
  await page.getByTestId("chain-pass").click();
  await expect(game).toHaveAttribute("data-phase", "over", { timeout: 120_000 });
  await page.getByRole("button", { name: "See results" }).click();
  await results(page, 300);
});

test("Tumble: trace a few words, then let the well overflow", async ({ page }) => {
  test.setTimeout(200_000);
  await start(page, "tumble");
  const game = page.getByTestId("tumble");
  for (let n = 0; n < 4; n++) {
    const hint = (await game.getAttribute("data-hint"))!.split(",").filter(Boolean);
    expect(hint.length).toBeGreaterThanOrEqual(3);
    for (const id of hint) await game.locator(`[data-id="${id}"]`).click();
    await game.locator(`[data-id="${hint[hint.length - 1]}"]`).click();
    await expect(game.locator(`[data-id="${hint[0]}"]`)).toHaveCount(0);
  }
  await expect(game).toHaveAttribute("data-phase", "over", { timeout: 150_000 });
  await page.getByRole("button", { name: "See results" }).click();
  await results(page, 80);
});

test("Weave: untangle all eight strands, give one up", async ({ page }) => {
  test.setTimeout(200_000);
  await start(page, "weave");
  const game = page.getByTestId("weave");
  for (let i = 0; i < 8; i++) {
    await expect(game).toHaveAttribute("data-round", String(i), { timeout: 15_000 });
    await expect(game).toHaveAttribute("data-phase", "play");
    if (i === 3) {
      await page.getByRole("button", { name: "Give up" }).click();
      await expect(game).toHaveAttribute("data-phase", "missed");
    } else {
      const mask = (await game.getAttribute("data-mask"))!;
      for (const [j, m] of [...mask].entries()) if (m === "1" && (await game.getAttribute("data-phase")) === "play") await game.locator(`[data-index="${j}"]`).click();
      await expect(game).toHaveAttribute("data-phase", "solved");
    }
    // Rounds move on by themselves.
  }
  await results(page, 700);
});

test("Hidden: find the hidden words, one wrong guess", async ({ page }) => {
  test.setTimeout(200_000);
  await start(page, "hidden");
  const game = page.getByTestId("hidden");
  for (let i = 0; i < 8; i++) {
    await expect(game).toHaveAttribute("data-round", String(i), { timeout: 15_000 });
    await expect(game).toHaveAttribute("data-phase", "play");
    const st = Number(await game.getAttribute("data-start"));
    const len = Number(await game.getAttribute("data-len"));
    if (i === 0) {
      await game.locator(`[data-index="${st + 1}"]`).click();
      await game.locator(`[data-index="${st + len - 1}"]`).click();
      await expect(game.locator("[data-wrong]").first()).toBeAttached();
    }
    await game.locator(`[data-index="${st}"]`).click();
    await game.locator(`[data-index="${st + len - 1}"]`).click();
    await expect(game).toHaveAttribute("data-phase", "solved");
    // Rounds move on by themselves.
  }
  await results(page, 700);
});

test("Dials: open every lock, reveal one", async ({ page }) => {
  test.setTimeout(200_000);
  await start(page, "dials");
  const game = page.getByTestId("dials");
  for (let i = 0; i < 6; i++) {
    await expect(game).toHaveAttribute("data-round", String(i), { timeout: 15_000 });
    await expect(game).toHaveAttribute("data-phase", "play");
    if (i === 2) {
      await page.getByRole("button", { name: "Reveal" }).click();
      await expect(game).toHaveAttribute("data-phase", "missed");
    } else {
      // The bot turns each dial home; any earlier solve (a different set of real words) also counts.
      const need = (await game.getAttribute("data-need"))!.split(",").map(Number);
      for (const [d, n] of need.entries())
        for (let t = 0; t < n; t++) if ((await game.getAttribute("data-phase")) === "play") await page.getByTestId(`dials-up-${d}`).click();
      await expect(game).toHaveAttribute("data-phase", "solved");
    }
    // Rounds move on by themselves.
  }
  await results(page, 500);
});
