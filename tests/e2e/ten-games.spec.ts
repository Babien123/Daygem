import { expect, type Page, test } from "@playwright/test";
import { PUZZLES } from "../../src/games/quartets/puzzles";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string, clock = false) {
  if (clock) await page.clock.install();
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function finish(page: Page, ms: number) {
  await page.clock.fastForward(ms);
  await page.clock.runFor(4000);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
}

test("Tint: find the odd shade level after level, then the clock runs out", async ({ page, isMobile }) => {
  await start(page, "tint", true);
  for (let level = 1; level <= 6; level++) {
    const grid = page.getByTestId("tint-grid");
    await expect(page.getByTestId("round")).toHaveText(String(level));
    if (level === 4) await shot(page, "tint-play", isMobile);
    await grid.locator('[data-answer="1"]').dispatchEvent("pointerdown");
  }
  await expect(page.getByTestId("round")).toHaveText("7");
  await finish(page, 46_000);
});

test("Clash: tap the ink colour, never the word", async ({ page, isMobile }) => {
  await start(page, "clash", true);
  for (let i = 0; i < 12; i++) {
    const word = page.getByTestId("clash-word");
    const ink = await word.getAttribute("data-ink");
    await page.getByRole("button", { name: ink!, exact: true }).dispatchEvent("pointerdown");
    if (i === 5) await shot(page, "clash-play", isMobile);
    await page.clock.runFor(120);
  }
  await expect(page.getByTestId("round")).toHaveText("12");
  await finish(page, 31_000);
});

test("Outline: name the country from its silhouette, eight rounds", async ({ page, isMobile }) => {
  await start(page, "outline");
  for (let r = 1; r <= 8; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (r === 1) await shot(page, "outline-ask", isMobile);
    await page.locator('button[data-state="idle"]').first().click();
    await expect(page.locator('button[data-state="answer"]')).toHaveCount(1);
    if (r === 1) await shot(page, "outline-reveal", isMobile);
    await page.getByRole("button", { name: r < 8 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Rank It: reorder with the arrows, lock in, see the true order", async ({ page, isMobile }) => {
  await start(page, "rankit");
  for (let r = 1; r <= 5; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await page.getByRole("button", { name: /^Move .* down$/ }).first().click();
    if (r === 1) await shot(page, "rankit-sort", isMobile);
    await page.getByRole("button", { name: "Lock in" }).click();
    await expect(page.getByText(/Perfect order!|The true order/)).toBeVisible();
    if (r === 1) await shot(page, "rankit-reveal", isMobile);
    await page.getByRole("button", { name: r < 5 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

function subsetSum(values: { i: number; v: number }[], target: number): number[] | null {
  // Prefer longer sums: try from the largest subset size down.
  const n = values.length;
  let best: number[] | null = null;
  const go = (k: number, left: number, pick: number[]) => {
    if (left === 0) {
      if (!best || pick.length > best.length) best = [...pick];
      return;
    }
    if (k >= n || left < 0) return;
    pick.push(values[k]!.i);
    go(k + 1, left - values[k]!.v, pick);
    pick.pop();
    go(k + 1, left, pick);
  };
  go(0, target, []);
  return best;
}

test("Sum Up: hit the target sum with tiles, the board refills", async ({ page, isMobile }) => {
  await start(page, "sumup", true);
  for (let clear = 0; clear < 4; clear++) {
    const target = Number(await page.getByTestId("sumup-target").locator("span").nth(1).textContent());
    const tiles = page.getByTestId("sumup-grid").locator("button");
    const values = (await tiles.evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-value"))))).map((v, i) => ({ i, v }));
    const pick = subsetSum(values, target);
    expect(pick).not.toBeNull();
    for (const [k, i] of pick!.entries()) {
      await tiles.nth(i).dispatchEvent("pointerdown");
      if (clear === 0 && k === pick!.length - 2) await shot(page, "sumup-play", isMobile);
    }
    await page.clock.runFor(600);
  }
  await finish(page, 61_000);
});

test("Turn: same or mirrored, under the clock", async ({ page, isMobile }) => {
  await start(page, "turn", true);
  for (let i = 0; i < 10; i++) {
    const answer = await page.getByTestId("turn-stage").getAttribute("data-answer");
    await page.getByRole("button", { name: answer === "mirror" ? /Mirror/ : /Same/ }).dispatchEvent("pointerdown");
    await page.clock.runFor(150);
    if (i === 4) await shot(page, "turn-play", isMobile);
  }
  await expect(page.getByTestId("round")).toHaveText("10");
  await finish(page, 46_000);
});

test("Stack: drop blocks until one misses", async ({ page, isMobile }) => {
  await start(page, "stack");
  const board = page.getByTestId("stack-board");
  for (let i = 0; i < 60; i++) {
    if (await page.getByTestId("final-score").isVisible()) break;
    // The game may end right before the tap: then the board is gone, and waiting for it would use up the test's time.
    await board.dispatchEvent("pointerdown", {}, { timeout: 1000 }).catch(() => {});
    if (i === 3) await shot(page, "stack-play", isMobile);
    await page.waitForTimeout(260 + ((i * 97) % 300));
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
});

test("Quartets: one wrong guess, then all four groups", async ({ page, isMobile }) => {
  await start(page, "quartets");
  const grid = page.getByTestId("quartets-grid");
  await expect(grid.locator("button")).toHaveCount(16);
  const words = (await grid.locator("button").allTextContents()).map((w) => w.trim());
  const puzzle = PUZZLES.find((p) => p.every((g) => g.words.every((w) => words.includes(w))));
  expect(puzzle).toBeTruthy();
  // A wrong guess: one word from each group.
  for (const g of puzzle!) await grid.getByRole("button", { name: g.words[0], exact: true }).click();
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByLabel("3 mistakes left")).toBeVisible();
  await page.getByRole("button", { name: "Deselect all" }).click();
  for (const [k, g] of puzzle!.entries()) {
    for (const w of g.words) await grid.getByRole("button", { name: w, exact: true }).click();
    if (k === 1) await shot(page, "quartets-picked", isMobile);
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page.getByText(g.name, { exact: true })).toBeVisible();
  }
  await expect(page.getByText("All four found")).toBeVisible();
  await shot(page, "quartets-won", isMobile);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

function solveCrowns(n: number, regions: number[]): number[] {
  const cols: number[] = [];
  const used = new Set<number>();
  const go = (r: number): boolean => {
    if (r === n) return true;
    for (let c = 0; c < n; c++) {
      const reg = regions[r * n + c]!;
      if (cols.includes(c) || used.has(reg)) continue;
      if (r > 0 && Math.abs(cols[r - 1]! - c) <= 1) continue;
      cols.push(c);
      used.add(reg);
      if (go(r + 1)) return true;
      cols.pop();
      used.delete(reg);
    }
    return false;
  };
  go(0);
  return cols.map((c, r) => r * n + c);
}

test("Crowns: solve three boards with one crown per row, column and colour", async ({ page, isMobile }) => {
  await start(page, "crowns");
  await page.waitForTimeout(900); // let the smooth scroll into view settle; cells are hit-tested by coordinates
  for (let round = 1; round <= 3; round++) {
    const board = page.getByTestId("crowns-board");
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${round} /`));
    const n = Number(await board.getAttribute("data-size"));
    const regions = await board.locator("[data-cell]").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-region"))));
    const crowns = solveCrowns(n, regions);
    expect(crowns).toHaveLength(n);
    for (const [k, cell] of crowns.entries()) {
      const el = board.locator(`[data-cell="${cell}"]`);
      await el.click();
      if (k < n - 1) await el.click();
      else {
        if (round === 1) await shot(page, "crowns-almost", isMobile);
        await el.click();
      }
    }
    await expect(board).toHaveAttribute("data-phase", "solved");
    if (round === 1) await shot(page, "crowns-solved", isMobile);
    await page.getByRole("button", { name: round < 3 ? /^Next puzzle/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Quickfire: call each sum right or wrong", async ({ page, isMobile }) => {
  await start(page, "quickfire", true);
  for (let i = 0; i < 10; i++) {
    const correct = await page.getByTestId("quickfire-sum").getAttribute("data-correct");
    await page.getByRole("button", { name: correct === "true" ? /Right/ : /Wrong/ }).dispatchEvent("pointerdown");
    await page.clock.runFor(150);
    if (i === 5) await shot(page, "quickfire-play", isMobile);
  }
  await expect(page.getByTestId("round")).toHaveText("10");
  await finish(page, 46_000);
});
