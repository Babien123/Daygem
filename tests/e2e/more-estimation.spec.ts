import { expect, type Page, test } from "@playwright/test";

/*
 * Third-wave estimation games: Carom, Fulcrum, Lob, Ripple, Swell. Each bot reads the answer from
 * the stage's data attributes, aims a little off on purpose for some rounds, and plays to the end.
 */

async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}

async function results(page: Page, min = 1) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThanOrEqual(min);
}

/** Client coordinates of a point given in an SVG's own viewBox units. */
async function toClient(page: Page, testId: string, x: number, y: number) {
  return page.getByTestId(testId).evaluate(
    (svg, [px, py]) => {
      const m = (svg as SVGSVGElement).getScreenCTM()!;
      const p = new DOMPoint(px, py).matrixTransform(m);
      return { x: p.x, y: p.y };
    },
    [x, y] as const,
  );
}

/** Press at a board point, slide a little, let go there. */
async function tapBoard(page: Page, testId: string, x: number, y: number) {
  const p = await toClient(page, testId, x, y);
  await page.mouse.move(p.x - 6, p.y - 4);
  await page.mouse.down();
  await page.mouse.move(p.x, p.y, { steps: 3 });
  await page.mouse.up();
}

const num = async (page: Page, testId: string, attr: string) => Number(await page.getByTestId(testId).getAttribute(attr));

test("Carom: call the cushion hits", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page, "carom");
  const stage = page.getByTestId("carom-stage");
  for (let i = 0; i < 10; i++) {
    await expect(stage).toHaveAttribute("data-phase", "ask", { timeout: 15_000 });
    const x = await num(page, "carom-stage", "data-x");
    const y = await num(page, "carom-stage", "data-y");
    // Round 3 is a clear miss: the far side of the table.
    await tapBoard(page, "carom-board", i === 2 ? 140 - x : x, i === 2 ? 80 - y : y);
    await expect(page.getByTestId("carom-next")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("estimation-verdict")).toBeVisible();
    await page.getByTestId("carom-next").click();
  }
  await results(page, 1000);
});

test("Fulcrum: balance bars and hang shapes", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page, "fulcrum");
  const stage = page.getByTestId("fulcrum-stage");
  for (let i = 0; i < 10; i++) {
    await expect(stage).toHaveAttribute("data-phase", "ask", { timeout: 15_000 });
    const x = await num(page, "fulcrum-stage", "data-tx");
    const y = await num(page, "fulcrum-stage", "data-ty");
    await tapBoard(page, "fulcrum-board", x + (i === 4 ? 3 : 0), y);
    await expect(page.getByTestId("fulcrum-next")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("fulcrum-next").click();
  }
  await results(page, 1000);
});

test("Lob: plant the flag where it lands", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page, "lob");
  const stage = page.getByTestId("lob-stage");
  for (let i = 0; i < 8; i++) {
    await expect(stage).toHaveAttribute("data-phase", "aim", { timeout: 15_000 });
    const land = await num(page, "lob-stage", "data-land");
    await tapBoard(page, "lob-board", land + (i === 1 ? 6 : 0), 82);
    await expect(page.getByTestId("lob-next")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("lob-next").click();
  }
  await results(page, 800);
});

test("Ripple: find where the stone fell, one round left to time out", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page, "ripple");
  const stage = page.getByTestId("ripple-stage");
  for (let i = 0; i < 10; i++) {
    await expect(stage).toHaveAttribute("data-phase", "ask", { timeout: 15_000 });
    if (i !== 5) {
      const x = await num(page, "ripple-stage", "data-x");
      const y = await num(page, "ripple-stage", "data-y");
      await tapBoard(page, "ripple-board", x, y);
    }
    await expect(page.getByTestId("ripple-next")).toBeVisible({ timeout: 20_000 });
    if (i === 5) await expect(page.getByText(/Time's up/)).toBeVisible();
    await page.getByTestId("ripple-next").click();
  }
  await results(page, 1000);
});

test("Swell: resize by dragging and nudging", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page, "swell");
  const stage = page.getByTestId("swell-stage");
  for (let i = 0; i < 8; i++) {
    await expect(stage).toHaveAttribute("data-phase", "ask", { timeout: 15_000 });
    await expect(page.getByTestId("swell-lock")).toBeDisabled();
    const target = await num(page, "swell-stage", "data-target");
    const scale = await num(page, "swell-stage", "data-scale");
    // Drag from 20 units right of the gold shape's centre to where the ratio matches the target.
    const want = i === 3 ? target * 1.5 : target;
    const a = await toClient(page, "swell-board", 83 + 20, 40);
    const b = await toClient(page, "swell-board", 83 + 20 * (want / scale), 40);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 6 });
    await page.mouse.up();
    // Then fine-tune with the buttons: one up, one down cancels out.
    await page.getByTestId("swell-bigger").click();
    await page.getByTestId("swell-smaller").click();
    await page.getByTestId("swell-lock").click();
    await expect(page.getByTestId("swell-next")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("estimation-verdict")).toBeVisible();
    await page.getByTestId("swell-next").click();
  }
  await results(page, 1000);
});
