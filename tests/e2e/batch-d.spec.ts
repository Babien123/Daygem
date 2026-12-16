import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (!SHOTS) return;
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
}

test("Elements: twelve symbols and names", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await start(page, "elements");
  const tile = page.getByTestId("elements-tile");
  for (let i = 0; i < 12; i++) {
    await expect(tile).not.toHaveAttribute("data-correct", /./);
    if (i === 0) await shot(page, "elements-ask", isMobile);
    if (i === 2) await shot(page, "elements-reverse", isMobile);
    const answer = (await tile.getAttribute("data-answer"))!;
    if (i === 1) {
      await page.locator("button[data-state=idle]").filter({ hasNotText: new RegExp(`^\\d?${answer}$`) }).first().click();
      await expect(tile).toHaveAttribute("data-correct", "false");
      await shot(page, "elements-wrong", isMobile);
    } else {
      await page.getByRole("button", { name: new RegExp(`^\\d?\\s*${answer}$`) }).click();
      await expect(tile).toHaveAttribute("data-correct", "true");
    }
    await page.keyboard.press("Enter");
  }
  await results(page);
});

test("Earlier: ten pairs", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await start(page, "earlier");
  const pair = page.getByTestId("earlier-pair");
  for (let i = 0; i < 10; i++) {
    await expect(pair).toHaveAttribute("data-phase", "ask");
    const first = Number(await pair.getAttribute("data-first"));
    const side = i === 3 ? 1 - first : first;
    await pair.locator("button").nth(side).click();
    await expect(pair).toHaveAttribute("data-phase", "reveal");
    if (i === 0) await shot(page, "earlier-right", isMobile);
    if (i === 3) await shot(page, "earlier-wrong", isMobile);
    await page.keyboard.press("Enter");
  }
  await results(page);
});

test("Linkword: type, hint, wrong guess and skip", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "linkword");
  const board = page.getByTestId("linkword-board");
  const input = page.getByTestId("linkword-input");
  for (let i = 0; i < 8; i++) {
    await expect(board).toHaveAttribute("data-phase", "ask");
    const answer = (await board.getAttribute("data-answer"))!;
    if (i === 0) await shot(page, "linkword-ask", isMobile);
    if (i === 1) {
      // A wrong guess of the right length shakes and clears; then use a hint.
      await input.pressSequentially("Q".repeat(answer.length));
      await expect(input).toHaveValue("");
      await page.getByRole("button", { name: /^Hint/ }).click();
      await input.pressSequentially(answer.slice(0, 1) === "" ? answer : answer.slice(1).toLowerCase());
    } else if (i === 2) {
      await page.getByRole("button", { name: "Skip" }).click();
    } else {
      await input.pressSequentially(answer.toLowerCase());
    }
    await expect(board).toHaveAttribute("data-phase", "reveal");
    await expect(board).toHaveAttribute("data-solved", i === 2 ? "false" : "true");
    if (i === 1) await shot(page, "linkword-solved", isMobile);
    await page.getByRole("button", { name: /Next puzzle|See results/ }).click();
  }
  await results(page);
});

test("Spellbound: twelve words", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await start(page, "spellbound");
  const list = page.getByTestId("spellbound-list");
  for (let i = 0; i < 12; i++) {
    await expect(list).toHaveAttribute("data-phase", "ask");
    const answer = (await list.getAttribute("data-answer"))!;
    if (i === 0) await shot(page, "spellbound-ask", isMobile);
    if (i === 4) await list.locator("button").filter({ hasNotText: new RegExp(`^\\d?${answer}$`) }).first().click();
    else await list.getByRole("button", { name: new RegExp(`^\\d?\\s*${answer}$`) }).click();
    await expect(list).toHaveAttribute("data-phase", "reveal");
    if (i === 4) await shot(page, "spellbound-wrong", isMobile);
    await page.keyboard.press("Enter");
  }
  await results(page);
});

test("Blackout: solve with the hint, then give up the last", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "blackout");
  const board = page.getByTestId("blackout-board");
  for (let i = 0; i < 5; i++) {
    if (i === 0) await shot(page, "blackout-start", isMobile);
    if (i === 4) {
      await page.getByRole("button", { name: "Give up" }).click();
      await shot(page, "blackout-gaveup", isMobile);
    } else {
      for (let k = 0; k < 12 && (await board.getAttribute("data-state")) !== "0"; k++) {
        await page.getByRole("button", { name: /^Hint/ }).click();
        const cell = board.locator("[data-hint]");
        const before = (await board.getAttribute("data-state"))!;
        await cell.dispatchEvent("click");
        // Wait for the board to change before the next hint, so a click can't land on the button that replaces Hint.
        await expect(board).not.toHaveAttribute("data-state", before);
      }
      await expect(board).toHaveAttribute("data-solved", "true");
      if (i === 1) await shot(page, "blackout-solved", isMobile);
    }
    await page.getByRole("button", { name: /Next board|See results/ }).click();
  }
  await results(page);
});

test("Blocks: count eight stacks", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "blocks");
  const stage = page.getByTestId("blocks-stage");
  for (let i = 0; i < 8; i++) {
    await expect(stage).toHaveAttribute("data-phase", "ask");
    const total = Number(await stage.getAttribute("data-total"));
    if (i === 4) {
      await shot(page, "blocks-ask", isMobile);
      await page.getByRole("button", { name: "Turn the view" }).click();
      await shot(page, "blocks-turned", isMobile);
    }
    const typed = String(i === 2 ? total + 1 : total);
    for (const d of typed) await page.getByRole("button", { name: d, exact: true }).click();
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(stage).toHaveAttribute("data-tone", i === 2 ? "wrong" : "right");
    if (i === 2) await shot(page, "blocks-off", isMobile);
    await page.getByRole("button", { name: /Next stack|See results/ }).click();
  }
  await results(page);
});
