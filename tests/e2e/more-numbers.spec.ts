import { expect, type Locator, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ?? null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (!SHOTS) return;
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "phone" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page, min = 1, wait = 20_000) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: wait });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
}
/** Click an SVG shape at a point inside it, relative to its bounding box. */
async function tapAt(page: Page, el: Locator, fx = 0.5, fy = 0.5) {
  // A new board flies in: measure it once it stands still, or the tap lands beside the target.
  await (await el.elementHandle())!.waitForElementState("stable");
  const b = (await el.boundingBox())!;
  await page.mouse.click(b.x + b.width * fx, b.y + b.height * fy);
}

test("Stepping Stones: walk every grid, one stray tap on the way", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "stepping");
  const game = page.getByTestId("stepping");
  for (let g = 0; g < 5; g++) {
    await expect(game).toHaveAttribute("data-round", String(g));
    await expect(game).not.toHaveAttribute("data-result", /./);
    const route = (await game.getAttribute("data-route"))!.split(",").map(Number);
    if (g === 0) {
      // A cell that isn't next to the start: a free hint, no penalty.
      await game.locator(`[data-cell="${route[route.length - 1]}"]`).click();
      await expect(page.getByText("Step to a neighbour of your last number")).toBeVisible();
    }
    for (const [k, c] of route.slice(1).entries()) {
      await game.locator(`[data-cell="${c}"]`).click();
      if (g === 1 && k === 2) await shot(page, "stepping", isMobile);
    }
    await expect(game).toHaveAttribute("data-result", "solved");
    await page.getByTestId("stepping-next").click();
  }
  await results(page, 5 * 300);
});

test("Checkout: finish every score, bust once", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "checkout");
  const game = page.getByTestId("checkout");
  const dart = async (id: string) => {
    const bed = game.locator(`[data-dart="${id}"]`).first();
    // The outer bull sits under the bullseye: aim off-centre for it.
    if (id === "S25") await tapAt(page, bed, 0.5, 0.1);
    else await tapAt(page, bed);
  };
  for (let r = 0; r < 6; r++) {
    await expect(game).toHaveAttribute("data-round", String(r));
    await expect(game).toHaveAttribute("data-phase", "aim");
    if (r === 0) {
      // Treble 20 is 60: more than any first target. Bust, then the visit starts over.
      await dart("T20");
      await expect(game).toHaveAttribute("data-phase", "bust");
      await expect(page.getByText(/too many/)).toBeVisible();
      await expect(game).toHaveAttribute("data-phase", "aim", { timeout: 5000 });
    }
    for (let k = 0; k < 3; k++) {
      const route = (await game.getAttribute("data-route"))!.split(",");
      await dart(route[0]!);
      if (r === 2 && k === 0 && route.length > 1) await shot(page, "checkout", isMobile);
      if (route.length === 1) break;
    }
    await expect(game).toHaveAttribute("data-phase", "done");
    await page.getByTestId("checkout-next").click();
  }
  await results(page, 6 * 300);
});

test("Odometer: hit every number that fits", async ({ page, isMobile }) => {
  test.setTimeout(150_000);
  await start(page, "odometer");
  const game = page.getByTestId("odometer");
  await expect(game).toBeVisible();
  // A bot in the page: press Space as soon as the counter shows an unhit match.
  await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('[data-testid="odometer"]')!;
    const check = () => {
      if (el.dataset.match === "1" && !el.dataset.marked) window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    };
    new MutationObserver(check).observe(el, { attributes: true });
    check();
  });
  await expect(game).toHaveAttribute("data-leg", "2", { timeout: 40_000 });
  await expect(game).toHaveAttribute("data-phase", "run", { timeout: 15_000 });
  await page.waitForTimeout(2500);
  await shot(page, "odometer", isMobile);
  // The reel runs about a minute in all; a clean run scores several thousand.
  await results(page, 2000, 60_000);
});

test("Slices: cut every pie, one wrong cut first", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "slices");
  const game = page.getByTestId("slices");
  for (let p = 0; p < 5; p++) {
    await expect(game).toHaveAttribute("data-round", String(p));
    await expect(game).not.toHaveAttribute("data-result", /./);
    const cuts = (await game.getAttribute("data-solution"))!.split(",").map(Number);
    const n = await game.getByTestId("slices-wedge").count();
    if (p === 0) {
      // A wrong cut, taken back again: costs a couple of moves, nothing else.
      const wrong = [...Array(n).keys()].find((c) => !cuts.includes(c))!;
      await tapAt(page, game.locator(`[data-cut="${wrong}"]`));
      await expect(game.locator(`[data-cut="${wrong}"]`)).toHaveAttribute("data-on", "true");
      await tapAt(page, game.locator(`[data-cut="${wrong}"]`));
    }
    for (const [k, c] of cuts.entries()) {
      await tapAt(page, game.locator(`[data-cut="${c}"]`));
      if (p === 3 && k === cuts.length - 2) await shot(page, "slices", isMobile);
    }
    await expect(game).toHaveAttribute("data-result", "solved");
    await page.getByTestId("slices-next").click();
  }
  await results(page, 5 * 300);
});
