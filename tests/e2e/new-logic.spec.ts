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
async function finalScore(page: Page) {
  return Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, ""));
}

test("Sixes: fill three grids, one wrong digit bounces off", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "sixes");
  for (let g = 0; g < 3; g++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${g + 1} /`));
    const board = page.getByTestId("sixes-board");
    const sol = (await board.getAttribute("data-solution"))!;
    const cells = board.locator("[data-cell]");
    let first = g === 0;
    for (let i = 0; i < 36; i++) {
      if ((await cells.nth(i).getAttribute("data-given")) !== null) continue;
      await cells.nth(i).click();
      if (first) {
        first = false;
        await page.getByRole("button", { name: `Digit ${sol[i] === "1" ? 2 : 1}` }).click();
        await expect(page.getByTestId("sixes-mistakes")).toHaveText("1");
        await expect(cells.nth(i)).not.toHaveAttribute("data-filled");
      }
      await page.getByRole("button", { name: `Digit ${sol[i]}` }).click();
    }
    await expect(board).toHaveAttribute("data-solved", "true");
    if (g === 0) await shot(page, "sixes-solved", isMobile);
    await page.getByRole("button", { name: /Next grid|See results/ }).click();
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(600);
});

test("Pixels: paint three boards, mark a cross, one wrong fill", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "pixels");
  for (let b = 0; b < 3; b++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${b + 1} /`));
    const board = page.getByTestId("pixels-board");
    const sol = (await board.getAttribute("data-solution"))!;
    const cells = board.locator("[data-cell]");
    if (b === 0) {
      const empty = sol.indexOf("0");
      await page.getByRole("button", { name: /Mark empty/ }).click();
      await cells.nth(empty).click();
      await expect(cells.nth(empty)).toHaveAttribute("data-mark", "2");
      await page.getByRole("button", { name: /^Fill/ }).click();
      const other = sol.indexOf("0", empty + 1);
      await cells.nth(other).click();
      await expect(page.getByTestId("pixels-mistakes")).toHaveText("1");
    }
    for (let i = 0; i < sol.length; i++) {
      if (sol[i] !== "1" || (await cells.nth(i).getAttribute("data-mark")) === "1") continue;
      await cells.nth(i).click();
    }
    await expect(board).toHaveAttribute("data-solved", "true");
    if (b === 2) await shot(page, "pixels-picture", isMobile);
    await page.getByRole("button", { name: /Next board|See results/ }).click();
  }
  await results(page);
});

test("Gridlock: drive four gems out on par", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "gridlock");
  for (let l = 0; l < 4; l++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${l + 1} /`));
    const board = page.getByTestId("gridlock-board");
    const path = (await board.getAttribute("data-path"))!.split(",").map((m) => m.split(":").map(Number) as [number, number]);
    const box = (await board.boundingBox())!;
    const cell = box.width / 6;
    for (const [i, to] of path) {
      const pos = (await board.getAttribute("data-pos"))!.split(",").map(Number);
      const b = (await board.locator(`[data-block="${i}"]`).boundingBox())!;
      const horiz = (await board.locator(`[data-block="${i}"]`).getAttribute("data-horiz")) !== null;
      const d = (to - pos[i]!) * cell;
      const x = b.x + (horiz ? cell / 2 : b.width / 2);
      const y = b.y + (horiz ? b.height / 2 : cell / 2);
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + (horiz ? d / 2 : 0), y + (horiz ? 0 : d / 2), { steps: 3 });
      await page.mouse.move(x + (horiz ? d : 0), y + (horiz ? 0 : d), { steps: 3 });
      await page.mouse.up();
      await expect(board).toHaveAttribute("data-pos", new RegExp(`^${[...pos.slice(0, i), to, ...pos.slice(i + 1)].join(",")}$`));
    }
    await expect(board).toHaveAttribute("data-solved", "true");
    await expect(page.getByTestId("gridlock-moves")).toHaveText(String(path.length));
    if (l === 0) await shot(page, "gridlock-free", isMobile);
    await page.getByRole("button", { name: /Next lot|See results/ }).click();
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(4 * 350);
});

const PEGS = ["Red", "Orange", "Yellow", "Green", "Blue", "Purple"];
test("Codebreak: crack three codes, one with a miss first", async ({ page, isMobile }) => {
  await start(page, "codebreak");
  for (let c = 0; c < 3; c++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${c + 1} /`));
    const secret = (await page.getByTestId("codebreak").getAttribute("data-secret"))!.split(",").map(Number);
    if (c === 0) {
      const guess = [0, 1, 2, 3].map((x) => (x + 1) % 6);
      for (const g of guess) await page.getByRole("button", { name: PEGS[g], exact: true }).click();
      await page.getByRole("button", { name: "Check" }).click();
      await expect(page.getByTestId("codebreak-left")).not.toHaveText("360");
      if (guess.join() !== secret.join()) await shot(page, "codebreak-feedback", isMobile);
    }
    if (!(await page.getByRole("button", { name: /Next code|See results/ }).isVisible())) {
      for (const g of secret) await page.getByRole("button", { name: PEGS[g], exact: true }).click();
      await page.getByRole("button", { name: "Check" }).click();
    }
    await expect(page.getByTestId("codebreak")).toHaveAttribute("data-cracked", "true");
    await page.getByRole("button", { name: /Next code|See results/ }).click();
  }
  await results(page);
});

test("Bridges: link three maps by dragging and tapping", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "bridges");
  for (let m = 0; m < 3; m++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${m + 1} /`));
    const board = page.getByTestId("bridges-board");
    const sol = (await board.getAttribute("data-solution"))!.split(",").map((e) => e.split("-").map(Number) as [number, number, number]);
    let first = true;
    for (const [a, b, v] of sol)
      for (let j = 0; j < v; j++) {
        if (first) {
          // The first bridge by dragging from one island toward the other.
          first = false;
          const A = (await board.locator(`[data-island="${a}"]`).boundingBox())!;
          const B = (await board.locator(`[data-island="${b}"]`).boundingBox())!;
          await page.mouse.move(A.x + A.width / 2, A.y + A.height / 2);
          await page.mouse.down();
          await page.mouse.move(B.x + B.width / 2, B.y + B.height / 2, { steps: 5 });
          await page.mouse.up();
          continue;
        }
        await board.locator(`[data-island="${a}"]`).click();
        await board.locator(`[data-island="${b}"]`).click();
      }
    await expect(board).toHaveAttribute("data-solved", "true");
    if (m === 2) await shot(page, "bridges-solved", isMobile);
    await page.getByRole("button", { name: /Next map|See results/ }).click();
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(600);
});
