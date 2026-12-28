import { expect, type Page, test } from "@playwright/test";

async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page, timeout = 15_000) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout });
}
/** The final score counts up, so poll until it passes the floor. */
async function scoreAbove(page: Page, floor: number) {
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 8000 }).toBeGreaterThan(floor);
}

test("Spot: find every difference in five scenes", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "spot");
  const board = page.getByTestId("spot-board");
  for (let sc = 0; sc < 5; sc++) {
    await expect(board).toHaveAttribute("data-scene", String(sc), { timeout: 8000 });
    await expect(board).toHaveAttribute("data-phase", "play");
    const pic = page.getByTestId(`spot-pic-${sc % 2}`);
    // A new scene grows into place: measure it once it stands still.
    await (await pic.elementHandle())!.waitForElementState("stable");
    const box = (await pic.boundingBox())!;
    const diffs = (await board.getAttribute("data-diffs"))!.split(";").map((p) => p.split(",").map(Number));
    expect(diffs.length).toBeGreaterThanOrEqual(3);
    for (const [x, y] of diffs) await pic.click({ position: { x: (x! / 200) * box.width, y: (y! / 130) * box.height } });
    await expect(board).toHaveAttribute("data-phase", "clear");
  }
  await results(page);
  await scoreAbove(page, 5 * 300);
});

test("Lookout: fifteen finds, one wrong tap", async ({ page }) => {
  test.setTimeout(90_000);
  await start(page, "lookout");
  const field = page.getByTestId("lookout-field");
  for (let i = 0; i < 15; i++) {
    if (i === 2) await field.locator("button:not([data-answer])").first().dispatchEvent("pointerdown");
    await field.locator("button[data-answer]").dispatchEvent("pointerdown");
    await expect(page.getByTestId("round")).toHaveText(String(i + 1));
  }
  await results(page, 60_000);
  await scoreAbove(page, 15 * 100);
});

test("Pair Up: ten walls, one wrong pair", async ({ page }) => {
  test.setTimeout(90_000);
  await start(page, "pairup");
  const wall = page.getByTestId("pairup-wall");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`), { timeout: 8000 });
    await expect(wall).not.toHaveAttribute("data-done", /./);
    if (i === 1) {
      const others = wall.locator("button:not([data-pair])");
      await others.nth(0).dispatchEvent("pointerdown");
      await others.nth(1).dispatchEvent("pointerdown");
      await expect(page.getByText(/Not a pair/)).toBeVisible();
    }
    const pair = wall.locator("button[data-pair]");
    await expect(pair).toHaveCount(2);
    await pair.nth(0).dispatchEvent("pointerdown");
    await pair.nth(1).dispatchEvent("pointerdown");
    await expect(wall).toHaveAttribute("data-done", "right");
  }
  await results(page);
  await scoreAbove(page, 10 * 100);
});

test("Same Same: call twenty cards, one wrong", async ({ page }) => {
  test.setTimeout(90_000);
  await start(page, "samesame");
  const pair = page.getByTestId("samesame-pair");
  for (let i = 0; i < 20; i++) {
    await expect(pair).not.toHaveAttribute("data-state", /./, { timeout: 5000 });
    const same = (await pair.getAttribute("data-same")) === "true";
    const say = i === 3 ? !same : same;
    await page.getByRole("button", { name: say ? "Same" : "Different", exact: true }).dispatchEvent("pointerdown");
    await expect(pair).toHaveAttribute("data-state", i === 3 ? "bad" : "ok");
  }
  await results(page, 60_000);
  await scoreAbove(page, 19 * 100);
});

test("Stray: tap the stray in twelve shoals", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "stray");
  const arena = page.getByTestId("stray-arena");
  for (let i = 0; i < 12; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`), { timeout: 8000 });
    await page.waitForTimeout(300);
    const stray = await arena.getAttribute("data-stray");
    const g = arena.locator(`[data-agent="${stray}"]`);
    // Wait until the stray is well inside the arena (darts wrap around the edges).
    let hit: { x: number; y: number } | null = null;
    for (let t = 0; t < 60 && !hit; t++) {
      const a = (await arena.boundingBox())!;
      const b = await g.boundingBox();
      if (b) {
        const x = b.x + b.width / 2;
        const y = b.y + b.height / 2;
        if (x > a.x + 20 && x < a.x + a.width - 20 && y > a.y + 20 && y < a.y + a.height - 20) hit = { x, y };
      }
      if (!hit) await page.waitForTimeout(100);
    }
    expect(hit).not.toBeNull();
    await arena.dispatchEvent("pointerdown", { clientX: hit!.x, clientY: hit!.y, button: 0, isPrimary: true });
    await expect(page.locator('[data-done="right"]')).toBeVisible();
  }
  await results(page);
  await scoreAbove(page, 12 * 100);
});
