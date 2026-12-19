import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page, min = 1) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
}

test("Pairs: clear all three boards, one slip on the way", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "pairs");
  const game = page.getByTestId("pairs");
  for (let b = 0; b < 3; b++) {
    await expect(game).toHaveAttribute("data-board", String(b), { timeout: 15_000 });
    await expect(game).toHaveAttribute("data-phase", "play", { timeout: 15_000 });
    const cards = page.getByTestId("pairs-card");
    const syms = await cards.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.symbol!));
    const groups = new Map<string, number[]>();
    syms.forEach((s, i) => groups.set(s, [...(groups.get(s) ?? []), i]));
    const pairs = [...groups.values()];
    if (b === 0) {
      // Two unseen cards: no penalty. Then one we have seen: a slip.
      await cards.nth(pairs[0]![0]!).click();
      await cards.nth(pairs[1]![0]!).click();
      await cards.nth(pairs[2]![0]!).click();
      await cards.nth(pairs[1]![0]!).click();
      await expect(page.getByText(/Slip/)).toBeVisible();
      await shot(page, "pairs-slip", isMobile);
    }
    for (const [a, c] of pairs) {
      await cards.nth(a!).click();
      await cards.nth(c!).click();
    }
    await expect(game).toHaveAttribute("data-phase", "clear");
  }
  await results(page, 24 * 100);
});

test("Retrace: draw the paths, miss once", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "retrace");
  const game = page.getByTestId("retrace");
  const centre = async (d: number) => {
    const b = (await game.locator(`[data-dot="${d}"]`).boundingBox())!;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  for (let n = 0; ; n++) {
    await expect(game).toHaveAttribute("data-phase", /^(draw|over)$/, { timeout: 30_000 });
    if ((await game.getAttribute("data-phase")) === "over") break;
    const path = (await game.getAttribute("data-path"))!.split(",").map(Number);
    if (n === 1) {
      const size = Number(await game.getAttribute("data-size"));
      const wrong = [...Array(size * size).keys()].find((d) => d !== path[0] && d !== path[1])!;
      for (const d of [path[0]!, wrong]) {
        const p = await centre(d);
        await page.mouse.click(p.x, p.y);
      }
      await expect(game).toHaveAttribute("data-phase", "fail");
      await shot(page, "retrace-fail", isMobile);
      continue;
    }
    const p0 = await centre(path[0]!);
    await page.mouse.move(p0.x, p0.y);
    await page.mouse.down();
    for (const d of path.slice(1)) {
      const p = await centre(d);
      await page.mouse.move(p.x, p.y, { steps: 5 });
    }
    await page.mouse.up();
    await expect(game).toHaveAttribute("data-phase", /^(done|over)$/);
  }
  await results(page, 1000);
});

test("Seen It: answer the whole deck, two mistakes", async ({ page, isMobile }) => {
  test.setTimeout(150_000);
  await start(page, "seenit");
  const game = page.getByTestId("seenit");
  for (let i = 0; i < 40; i++) {
    await expect(game).toHaveAttribute("data-index", String(i), { timeout: 10_000 });
    await expect(game).toHaveAttribute("data-phase", "show", { timeout: 10_000 });
    const seen = (await game.getAttribute("data-seen")) === "true";
    const wrong = i === 6 || i === 17;
    await page.getByTestId(seen !== wrong ? "seenit-seen" : "seenit-new").dispatchEvent("pointerdown");
    if (i === 6) await shot(page, "seenit-wrong", isMobile);
  }
  await results(page, 38 * 100);
});

test("Rewind: rewind every route, one wrong hop", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "rewind");
  const game = page.getByTestId("rewind");
  for (let n = 0; ; n++) {
    await expect(game).toHaveAttribute("data-phase", /^(input|over)$/, { timeout: 30_000 });
    if ((await game.getAttribute("data-phase")) === "over") break;
    const answer = (await game.getAttribute("data-answer"))!.split(",");
    if (n === 2) {
      await page.getByTestId(`rewind-${answer[0] === "up" ? "down" : "up"}`).dispatchEvent("pointerdown");
      await expect(game).toHaveAttribute("data-phase", "fail");
      await shot(page, "rewind-fail", isMobile);
      continue;
    }
    if (n === 0) {
      // Keyboard works too.
      for (const d of answer) await page.keyboard.press(`Arrow${d[0]!.toUpperCase()}${d.slice(1)}`);
    } else for (const d of answer) await page.getByTestId(`rewind-${d}`).dispatchEvent("pointerdown");
    await expect(game).toHaveAttribute("data-phase", /^(done|over)$/);
  }
  await results(page, 1000);
});

test("Snapshot: answer every question about eight scenes", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "snapshot");
  const game = page.getByTestId("snapshot");
  for (let n = 0; n < 24; n++) {
    await expect(game).toHaveAttribute("data-phase", "ask", { timeout: 20_000 });
    const kind = await game.getAttribute("data-kind");
    const answer = Number(await game.getAttribute("data-answer"));
    const wrong = n === 4;
    if (kind === "where") await game.locator(`[data-testid="snapshot-cell"][data-cell="${wrong ? (answer + 1) % 9 : answer}"]`).click();
    else await game.locator(`[data-testid="snapshot-option"][data-index="${wrong ? (answer + 1) % 4 : answer}"]`).click();
    await expect(game).toHaveAttribute("data-phase", "feedback");
    if (n === 4) await shot(page, "snapshot-wrong", isMobile);
  }
  await results(page, 23 * 100);
});
