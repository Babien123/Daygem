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

test("Angle: estimate eight angles", async ({ page, isMobile }) => {
  await start(page, "angle");
  const stage = page.getByTestId("angle-stage");
  for (let i = 0; i < 8; i++) {
    const answer = Number(await stage.getAttribute("data-answer"));
    // The second round is one of the first four, whose slider stops at 175°.
    const target = i === 1 ? Math.min(175, answer + 9) : answer;
    await page.getByRole("slider", { name: /estimate/ }).fill(String(target));
    await expect(page.getByTestId("angle-guess")).toHaveText(`${target}°`);
    await page.getByRole("button", { name: /Lock in/ }).click();
    if (i === 1) {
      await page.waitForTimeout(800);
      await shot(page, "angle-reveal", isMobile);
    }
    await page.getByRole("button", { name: /Next angle|See results/ }).click();
  }
  await results(page);
});

test("Tick: stop six stopwatches", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await start(page, "tick");
  const watch = page.getByTestId("tick-watch");
  for (let i = 0; i < 6; i++) {
    const ms = Number(await page.getByTestId("tick-target").getAttribute("data-ms"));
    // Start and stop from inside the page for honest timing.
    await page.evaluate(
      (ms) =>
        new Promise<void>((done) => {
          const w = document.querySelector<HTMLElement>("[data-testid=tick-watch]")!;
          w.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
          setTimeout(() => {
            w.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
            done();
          }, ms);
        }),
      ms + (i === 2 ? 400 : 0),
    );
    await expect(watch).toHaveAttribute("data-phase", "stopped");
    if (i === 2) await shot(page, "tick-late", isMobile);
    await page.getByRole("button", { name: /^(Next|See results)/ }).click();
  }
  await results(page);
});

test("Tally: keep six running totals", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "tally");
  const stage = page.getByTestId("tally-stage");
  await page.getByRole("button", { name: /^Start/ }).click();
  for (let i = 0; i < 6; i++) {
    if (i === 0) {
      await page.waitForTimeout(2200);
      await shot(page, "tally-stream", isMobile);
    }
    await expect(stage).toHaveAttribute("data-phase", "answer", { timeout: 20_000 });
    const answer = (await stage.getAttribute("data-answer"))!;
    const typed = i === 1 ? String(Number(answer) + 1) : answer;
    for (const d of typed) await page.getByRole("button", { name: d, exact: true }).click();
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(stage).toHaveAttribute("data-phase", "result");
    if (i === 1) await shot(page, "tally-result", isMobile);
    await page.getByRole("button", { name: /Next chain|See results/ }).click();
  }
  await results(page);
});

test("Weigh In: pick the bigger side fifteen times", async ({ page, isMobile }) => {
  await start(page, "weighin");
  for (let i = 0; i < 15; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    const pair = page.getByTestId("weighin-pair");
    const bigger = Number(await pair.getAttribute("data-bigger"));
    const pick = i === 4 ? 1 - bigger : bigger;
    await pair.getByRole("button").nth(pick).click();
    if (i === 4) await shot(page, "weighin-wrong", isMobile);
  }
  await results(page);
});

test("Odd Tile: find twelve odd ones", async ({ page, isMobile }) => {
  await start(page, "oddtile");
  for (let i = 0; i < 12; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    const grid = page.getByTestId("oddtile-grid");
    if (i === 9) await shot(page, "oddtile-ask", isMobile);
    const odd = await grid.getAttribute("data-odd");
    await grid.locator(`[data-cell="${i === 3 ? (Number(odd) + 1) % 16 : odd}"]`).dispatchEvent("pointerdown");
    if (i === 3) await shot(page, "oddtile-wrong", isMobile);
  }
  await results(page);
});

test("Shift: spot what changed in eight scenes", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await start(page, "shift");
  const board = page.getByTestId("shift-board");
  await page.getByRole("button", { name: /Show the first scene/ }).click();
  for (let i = 0; i < 8; i++) {
    if (i === 0) await shot(page, "shift-study", isMobile);
    await expect(board).toHaveAttribute("data-phase", "find", { timeout: 10_000 });
    const target = await board.getAttribute("data-target");
    await board.locator(`[data-id="${target}"]`).click();
    await expect(board).toHaveAttribute("data-phase", /result|study/);
    if (i === 0) await shot(page, "shift-found", isMobile);
  }
  await results(page);
});
