import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page, min: number) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 6000 }).toBeGreaterThanOrEqual(min);
}
async function nextRound(page: Page, game: ReturnType<Page["getByTestId"]>) {
  await expect(game).toHaveAttribute("data-phase", "done");
  await page.getByTestId("next").click();
}

test("Campsite: pitch every tent, one hint on the first field", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "campsite");
  const game = page.getByTestId("campsite");
  for (let f = 0; f < 3; f++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${f + 1} /`), { timeout: 30_000 });
    await expect(game).toHaveAttribute("data-phase", "play");
    const board = page.getByTestId("campsite-board");
    const tents = (await board.getAttribute("data-solution"))!.split(",").map(Number);
    if (f === 0) {
      // A grass mark on an empty non-tree square, then a hint places a tent.
      const empties = await board.locator('[data-cell]:not([data-tree])[data-mark="0"]').evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.cell)));
      const idx = empties.find((c) => !tents.includes(c))!;
      const grass = board.locator(`[data-cell="${idx}"]`);
      await grass.click();
      await expect(grass).toHaveAttribute("data-mark", "1");
      await grass.click();
      await expect(grass).toHaveAttribute("data-mark", "2");
      await page.getByTestId("campsite-hint").click();
      await shot(page, "campsite-play", isMobile);
    }
    for (const t of tents) {
      const cell = board.locator(`[data-cell="${t}"]`);
      for (let i = 0; i < 3 && (await cell.getAttribute("data-mark")) !== "1"; i++) {
        if ((await game.getAttribute("data-phase")) === "done") break;
        await cell.click();
      }
    }
    await expect(board).toHaveAttribute("data-solved", "true");
    await nextRound(page, game);
  }
  await results(page, 600);
});

test("Lamplight: light every room", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "lamplight");
  const game = page.getByTestId("lamplight");
  for (let r = 0; r < 3; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r + 1} /`), { timeout: 30_000 });
    await expect(game).toHaveAttribute("data-phase", "play");
    const board = page.getByTestId("lamplight-board");
    const lamps = (await board.getAttribute("data-solution"))!.split(",").map(Number);
    if (r === 0) {
      // The first lamp lights its lines.
      const first = board.locator(`[data-cell="${lamps[0]}"]`);
      await first.click();
      await expect(first).toHaveAttribute("data-mark", "1");
      await expect(page.getByTestId("lamplight-lit")).not.toHaveText("0%");
      await shot(page, "lamplight-play", isMobile);
    }
    for (const l of lamps) {
      const cell = board.locator(`[data-cell="${l}"]`);
      if ((await cell.getAttribute("data-mark")) === "1") continue;
      await cell.click();
    }
    await expect(board).toHaveAttribute("data-solved", "true");
    await expect(page.getByTestId("lamplight-lit")).toHaveText("100%");
    await nextRound(page, game);
  }
  await results(page, 600);
});

test("Mirrors: turn every mirror, one hint", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "mirrors");
  const game = page.getByTestId("mirrors");
  for (let b = 0; b < 3; b++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${b + 1} /`), { timeout: 30_000 });
    await expect(game).toHaveAttribute("data-phase", "play");
    const board = page.getByTestId("mirrors-board");
    const sol = (await board.getAttribute("data-solution"))!.split(",").map(Number);
    if (b === 1) {
      await page.getByTestId("mirrors-hint").click();
      await expect(board.locator('[data-slot="0"]')).toHaveAttribute("data-mirror", String(sol[0]));
    }
    for (let j = 0; j < sol.length; j++) {
      const slot = board.locator(`[data-slot="${j}"]`);
      for (let i = 0; i < 3 && (await slot.getAttribute("data-mirror")) !== String(sol[j]); i++) {
        if ((await game.getAttribute("data-phase")) === "done") break;
        await slot.click();
      }
      if (b === 0 && j === Math.floor(sol.length / 2)) await shot(page, "mirrors-play", isMobile);
    }
    await expect(board).toHaveAttribute("data-solved", "true");
    await nextRound(page, game);
  }
  await results(page, 600);
});

test("Liars: one wrong verdict, then crack every case", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "liars");
  const game = page.getByTestId("liars");
  for (let c = 0; c < 3; c++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${c + 1} /`), { timeout: 30_000 });
    await expect(game).toHaveAttribute("data-phase", "play");
    const honest = [...(await game.getAttribute("data-honest"))!].map((x) => x === "1");
    await expect(page.getByTestId("liars-check")).toBeDisabled();
    const mark = async (i: number, h: boolean) => page.getByTestId(`liars-${h ? "honest" : "liar"}-${i}`).click();
    for (let i = 0; i < honest.length; i++) await mark(i, c === 0 && i === 0 ? !honest[i] : honest[i]!);
    if (c === 0) {
      await shot(page, "liars-play", isMobile);
      await page.getByTestId("liars-check").click();
      await expect(page.getByTestId("liars-wrong")).toHaveText("1");
      await mark(0, honest[0]!);
    }
    await page.getByTestId("liars-check").click();
    await nextRound(page, game);
  }
  await results(page, 500);
});

test("Haul: step, undo, then follow the hints home", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "haul");
  const game = page.getByTestId("haul");
  for (let l = 0; l < 3; l++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${l + 1} /`), { timeout: 30_000 });
    await expect(game).toHaveAttribute("data-phase", "play");
    const board = page.getByTestId("haul-board");
    if (l === 0) {
      const before = await board.getAttribute("data-player");
      for (const key of ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"]) {
        await page.keyboard.press(key);
        if ((await board.getAttribute("data-player")) !== before) break;
      }
      await expect(page.getByTestId("haul-moves")).toHaveText("1");
      await page.getByTestId("haul-undo").click();
      await expect(page.getByTestId("haul-moves")).toHaveText("0");
      await expect(board).toHaveAttribute("data-player", before!);
    }
    // One hint is one step. The last warehouse can be 89 steps long, one time in a hundred.
    for (let i = 0; i < 160 && (await game.getAttribute("data-phase")) === "play"; i++) {
      await page.getByTestId("haul-hint").click();
      if (l === 0 && i === 2) await shot(page, "haul-play", isMobile);
    }
    await expect(board).toHaveAttribute("data-solved", "true");
    await nextRound(page, game);
  }
  await results(page, 180);
});
