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
const finalScore = async (page: Page) => Number(await page.getByTestId("final-score").getAttribute("data-score"));

test("Pipes: turn every tile home on five boards", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "pipes");
  const board = page.getByTestId("pipes-board");
  for (let b = 0; b < 5; b++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${b + 1} /`));
    await expect(board).toHaveAttribute("data-phase", "play");
    const cells = board.locator("button");
    const n = await cells.count();
    for (let c = 0; c < n; c++) {
      const need = Number(await cells.nth(c).getAttribute("data-need"));
      for (let k = 0; k < need && (await board.getAttribute("data-phase")) === "play"; k++) await cells.nth(c).click();
    }
    await expect(board).toHaveAttribute("data-phase", /flow|reveal/);
    if (b === 0) await shot(page, "pipes-flow", isMobile);
    await page.getByRole("button", { name: /Next board|See results/ }).click();
  }
  await results(page);
  expect(await finalScore(page)).toBeGreaterThan(5 * 100);
});

test("Reflect: paint eight reflections, one with a mistake", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "reflect");
  const board = page.getByTestId("reflect-board");
  for (let i = 0; i < 8; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await expect(board).toHaveAttribute("data-phase", "ask");
    const targets = board.locator("button[data-target]");
    const n = await targets.count();
    expect(n).toBeGreaterThan(2);
    for (let k = i === 2 ? 1 : 0; k < n; k++) await targets.nth(k).click();
    if (i === 2) await board.locator("button:not([data-target])").first().click();
    await page.getByTestId("reflect-check").click();
    await expect(board.locator('[data-state="hit"]')).toHaveCount(i === 2 ? n - 1 : n);
    if (i === 2) {
      await expect(board.locator('[data-state="miss"]')).toHaveCount(1);
      await expect(board.locator('[data-state="extra"]')).toHaveCount(1);
      await shot(page, "reflect-mistake", isMobile);
    }
    await page.getByRole("button", { name: /Next shape|See results/ }).click();
  }
  await results(page);
  expect(await finalScore(page)).toBeGreaterThan(7 * 100);
});

test("Net: pick the net that folds into each cube", async ({ page, isMobile }) => {
  await start(page, "net");
  const stage = page.getByTestId("net-stage");
  for (let i = 0; i < 8; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await expect(stage).toHaveAttribute("data-phase", "ask");
    const c = Number(await stage.getAttribute("data-correct"));
    const pick = i === 1 ? (c + 1) % 4 : c;
    await page.getByRole("button", { name: `Net ${pick + 1}`, exact: true }).click();
    await expect(stage).toHaveAttribute("data-result", i === 1 ? "wrong" : "right");
    if (i === 3) await shot(page, "net-letters", isMobile);
    await page.getByRole("button", { name: /Next cube|See results/ }).click();
  }
  await results(page);
  expect(await finalScore(page)).toBeGreaterThan(7 * 100);
});

test("Viewpoint: pick what the eye sees on ten stacks", async ({ page, isMobile }) => {
  await start(page, "viewpoint");
  const stage = page.getByTestId("viewpoint-stage");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await expect(stage).toHaveAttribute("data-phase", "ask");
    const c = Number(await stage.getAttribute("data-correct"));
    await page.getByRole("button", { name: `Outline ${(i === 4 ? (c + 2) % 4 : c) + 1}`, exact: true }).click();
    await expect(stage).toHaveAttribute("data-tone", i === 4 ? "wrong" : "right");
    if (i === 0) await shot(page, "viewpoint-right", isMobile);
    await page.getByRole("button", { name: /Next stack|See results/ }).click();
  }
  await results(page);
  expect(await finalScore(page)).toBeGreaterThan(9 * 100);
});

test("Roll: steer the die home on six boards", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "roll");
  const board = page.getByTestId("roll-board");
  const label = { west: "Roll up-left", north: "Roll up-right", south: "Roll down-left", east: "Roll down-right" } as const;
  for (let b = 0; b < 6; b++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${b + 1} /`));
    await expect(board).toHaveAttribute("data-phase", "play");
    const solution = (await board.getAttribute("data-solution"))!.split(",") as (keyof typeof label)[];
    for (const [k, d] of solution.entries()) {
      const moves = page.getByTestId("roll-moves");
      await page.getByRole("button", { name: label[d] }).click();
      await expect(moves).toHaveText(String(k + 1));
      // Wait for the die to land before the next roll (the game would queue it anyway).
      await page.waitForTimeout(220);
    }
    await expect(board).toHaveAttribute("data-phase", /won|reveal/);
    if (b === 0) await shot(page, "roll-won", isMobile);
    await page.getByRole("button", { name: /Next board|See results/ }).click();
  }
  await results(page);
  expect(await finalScore(page)).toBeGreaterThan(6 * 200);
});
