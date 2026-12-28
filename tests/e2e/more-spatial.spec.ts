import { expect, type Page, test } from "@playwright/test";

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

/** Fixed-round pick-one games: answer from data-correct, miss round 2 on purpose. */
async function quiz(page: Page, id: string, rounds: number, isMobile: boolean) {
  const game = page.getByTestId(id);
  for (let i = 0; i < rounds; i++) {
    await expect(game).toHaveAttribute("data-round", String(i), { timeout: 15_000 });
    await expect(game).toHaveAttribute("data-phase", "ask");
    if (i === 3) await shot(page, id, isMobile);
    const correct = Number(await game.getAttribute("data-correct"));
    await page.getByTestId(`${id}-option`).nth(i === 2 ? (correct + 1) % 4 : correct).click();
    await expect(game).toHaveAttribute("data-phase", "reveal");
    if (i === 2) await shot(page, `${id}-reveal`, isMobile);
    await page.getByTestId("next").click();
  }
}

test("Gears: read the train, one miss", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "gears");
  await quiz(page, "gears", 10, isMobile);
  await results(page, 9 * 100);
});

test("Slice: pick the true shape, one miss", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "slice");
  await quiz(page, "slice", 10, isMobile);
  await results(page, 9 * 100);
});

test("Rover: tap where it stops (or started), one miss", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "rover");
  const game = page.getByTestId("rover");
  for (let i = 0; i < 8; i++) {
    await expect(game).toHaveAttribute("data-round", String(i), { timeout: 15_000 });
    await expect(game).toHaveAttribute("data-phase", "ask");
    if (i === 5) await shot(page, "rover", isMobile);
    const [x, y] = (await game.getAttribute("data-answer"))!.split(",").map(Number) as [number, number];
    const cell = i === 1 ? `${x === 0 ? 2 : 0},${y}` : `${x},${y}`;
    await game.locator(`[data-cell="${cell}"]`).click();
    await expect(game).toHaveAttribute("data-phase", "reveal");
    if (i === 1) await shot(page, "rover-reveal", isMobile);
    await page.getByTestId("next").click();
  }
  await results(page, 7 * 100);
});

test("Cast: build each stack at par, overbuild one", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "cast");
  const game = page.getByTestId("cast");
  for (let i = 0; i < 6; i++) {
    await expect(game).toHaveAttribute("data-round", String(i), { timeout: 15_000 });
    await expect(game).toHaveAttribute("data-phase", "ask");
    const ex = JSON.parse((await game.getAttribute("data-example"))!) as number[][];
    let want = ex;
    if (i === 1) {
      // Every tower as tall as both shadows allow: matches, but over par.
      const front = ex[0]!.map((_, x) => Math.max(...ex.map((r) => r[x]!)));
      const side = ex.map((r) => Math.max(...r));
      want = side.map((s) => front.map((f) => Math.min(f, s)));
    }
    await expect(page.getByTestId("cast-done")).toBeDisabled();
    for (const [y, row] of want.entries())
      for (const [x, v] of row.entries()) for (let c = 0; c < v; c++) await game.locator(`[data-testid="cast-cell"][data-x="${x}"][data-y="${y}"]`).click();
    await expect(game).toHaveAttribute("data-matched", "true");
    if (i === 2) await shot(page, "cast", isMobile);
    await page.getByTestId("cast-done").click();
    await expect(game).toHaveAttribute("data-phase", "reveal");
    if (i === 1) await shot(page, "cast-reveal", isMobile);
    await page.getByTestId("next").click();
  }
  await results(page, 6 * 150);
});

test("Inlay: fill every silhouette, by drag and by tap", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "inlay");
  const game = page.getByTestId("inlay");
  for (let i = 0; i < 5; i++) {
    await expect(game).toHaveAttribute("data-round", String(i), { timeout: 15_000 });
    await expect(game).toHaveAttribute("data-phase", "ask");
    const sol = JSON.parse((await game.getAttribute("data-solution"))!) as { id: number; turns: number; home: [number, number][] }[];
    for (const [n, pc] of sol.entries()) {
      const piece = page.locator(`[data-testid="inlay-piece"][data-id="${pc.id}"]`);
      // First tap picks it, each further tap turns it a quarter.
      await piece.click();
      for (let t = 0; t < pc.turns; t++) await piece.click();
      await expect(piece).toHaveAttribute("data-turns", String(pc.turns));
      const anchor = [...pc.home].sort((a, b) => a[1] - b[1] || a[0] - b[0])[0]!;
      const target = game.locator(`[data-cell="${anchor[0]},${anchor[1]}"]`);
      if (i % 2 === 0 && n === 0 && !isMobile) {
        // Real drag: grab the piece at its anchor square, drop over the target square.
        const minX = Math.min(...pc.home.map((c) => c[0]));
        const minY = Math.min(...pc.home.map((c) => c[1]));
        const w = Math.max(...pc.home.map((c) => c[0])) - minX + 1;
        const h = Math.max(...pc.home.map((c) => c[1])) - minY + 1;
        // One square, from the layout width (the quarter-turn animation may still be rotating the drawing,
        // and its box is taller than the drawing itself). The drawing sits in the middle of its button.
        const pb = (await piece.boundingBox())!;
        const sq = (await piece.locator("svg").evaluate((el) => el.clientWidth)) / w;
        const tb = (await target.boundingBox())!;
        await page.mouse.move(pb.x + pb.width / 2 + (anchor[0] - minX + 0.5 - w / 2) * sq, pb.y + pb.height / 2 + (anchor[1] - minY + 0.5 - h / 2) * sq);
        await page.mouse.down();
        await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 8 });
        if (i === 0) await shot(page, "inlay-drag", isMobile);
        await page.mouse.up();
      } else {
        await target.click();
      }
      if (n < sol.length - 1) await expect(piece).toHaveCount(0);
      if (i === 1 && n === 1) await shot(page, "inlay", isMobile);
    }
    await expect(game).toHaveAttribute("data-phase", "reveal");
    await page.getByTestId("next").click();
  }
  await results(page, 5 * 120);
});
