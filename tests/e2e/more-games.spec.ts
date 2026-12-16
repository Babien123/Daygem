import { expect, type Page, test } from "@playwright/test";
import { solve } from "../../src/games/reckon/logic";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}

test("Seek: drag across hidden words", async ({ page, isMobile }) => {
  await start(page, "seek");
  const grid = page.getByTestId("seek-grid");
  await expect(page.getByRole("list", { name: "Words to find" }).locator("li")).toHaveCount(6);
  await page.waitForTimeout(800); // cells animate in
  const words = await page.getByRole("list", { name: "Words to find" }).locator("li").allTextContents();
  expect(words).toHaveLength(6);
  // Find each word's cells by reading the grid, then drag from its first to its last letter.
  const letters = await grid.locator("[data-cell]").allTextContents();
  const N = 9;
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
  const locate = (w: string) => {
    for (let c = 0; c < N * N; c++)
      for (const [dx, dy] of dirs) {
        let ok = true;
        for (let i = 0; i < w.length && ok; i++) {
          const x = (c % N) + dx! * i;
          const y = Math.floor(c / N) + dy! * i;
          ok = x >= 0 && y >= 0 && x < N && y < N && letters[y * N + x] === w[i];
        }
        if (ok) return [c, (Math.floor(c / N) + dy! * (w.length - 1)) * N + (c % N) + dx! * (w.length - 1)] as const;
      }
    return null;
  };
  for (const [k, w] of words.entries()) {
    const ends = locate(w.trim());
    expect(ends, w).not.toBeNull();
    const a = (await grid.locator(`[data-cell="${ends![0]}"]`).boundingBox())!;
    const b = (await grid.locator(`[data-cell="${ends![1]}"]`).boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
    await page.mouse.up();
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${k + 1} /`));
    if (k === 2) await shot(page, "seek-play", isMobile);
  }
  await expect(page.getByText(/All six!/)).toBeVisible();
  await shot(page, "seek-won", isMobile);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Jumble: type and tap words, skip one", async ({ page, isMobile }) => {
  await start(page, "jumble");
  const tiles = page.getByTestId("jumble-tiles");
  for (let k = 0; k < 4; k++) {
    const word = (await tiles.getAttribute("data-word"))!;
    if (k === 0) {
      // Tap the letters.
      const used = new Set<number>();
      const letters = await tiles.locator("button").allTextContents();
      for (const ch of word) {
        const idx = letters.findIndex((l, i) => l === ch && !used.has(i));
        used.add(idx);
        await tiles.locator("button").nth(idx).dispatchEvent("pointerdown");
        if (used.size === 3) await shot(page, "jumble-play", isMobile);
      }
    } else await page.keyboard.type(word);
    await expect(page.getByTestId("round")).toHaveText(String(k + 1));
    await page.waitForTimeout(750);
  }
  await page.getByRole("button", { name: /^Skip/ }).click();
  await expect(page.getByText(/^It was /)).toBeVisible();
  await shot(page, "jumble-skip", isMobile);
});

test("Swarm: estimate six swarms", async ({ page, isMobile }) => {
  await start(page, "swarm");
  const field = page.getByTestId("swarm-field");
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (r === 1) {
      await page.waitForTimeout(900);
      await shot(page, "swarm-show", isMobile);
    }
    await expect(page.getByText("Gone. Your estimate?")).toBeVisible({ timeout: 5000 });
    const count = Number(await field.getAttribute("data-count"));
    const t = (Math.log(count * 1.1) - Math.log(5)) / (Math.log(1000) - Math.log(5));
    await page.getByRole("slider", { name: "Your estimate" }).fill(String(t));
    await page.getByRole("button", { name: "Lock in" }).click();
    await expect(page.getByText("There were")).toBeVisible();
    if (r === 1) {
      await page.waitForTimeout(1000);
      await shot(page, "swarm-reveal", isMobile);
    }
    await page.getByRole("button", { name: r < 6 ? /^Next swarm/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Capitals: ten countries, one wrong on purpose", async ({ page, isMobile }) => {
  await start(page, "capitals");
  const card = page.getByTestId("capitals-card");
  for (let r = 1; r <= 10; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const answer = (await card.getAttribute("data-answer"))!;
    if (r === 3) {
      await page.locator('button[data-state="idle"]').filter({ hasNotText: answer }).first().click();
      await expect(page.getByText(/Wrong · it's/)).toBeVisible();
      await shot(page, "capitals-wrong", isMobile);
    } else {
      await page.getByRole("button", { name: new RegExp(`${answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) }).click();
      if (r === 2) await shot(page, "capitals-right", isMobile);
    }
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
});

test("Reckon: solve five puzzles with the solver's steps", async ({ page, isMobile }) => {
  await start(page, "reckon");
  for (let r = 1; r <= 5; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const target = Number(await page.getByTestId("reckon-target").locator(".num").textContent());
    const nums = (await page.getByTestId("reckon-chips").locator("button").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-value")))));
    const steps = solve(nums, target)!;
    expect(steps).not.toBeNull();
    for (const step of steps) {
      const [a, op, b] = step.split(" = ")[0]!.split(" ");
      // The last result stays selected; only tap the first number if it isn't already.
      const selected = page.getByTestId("reckon-chips").locator(`button[data-value="${a}"][data-sel]`);
      if (!(await selected.count())) await page.getByTestId("reckon-chips").locator(`button[data-value="${a}"]`).first().click();
      await page.getByRole("button", { name: { "+": "Plus", "-": "Minus", "×": "Times", "÷": "Divide" }[op!]!, exact: true }).click();
      const second = page.getByTestId("reckon-chips").locator(`button[data-value="${b}"]:not([data-sel])`).first();
      await second.click();
      if (r === 1 && step === steps[0]) await shot(page, "reckon-play", isMobile);
    }
    await expect(page.getByTestId("reckon-target")).toHaveAttribute("data-phase", "solved");
    if (r === 1) await shot(page, "reckon-solved", isMobile);
    await page.getByRole("button", { name: r < 5 ? /^Next puzzle/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});
