import { expect, type Page, test } from "@playwright/test";

async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
}
const phaseIs = (page: Page, testId: string, phase: string, timeout = 8000) =>
  page.waitForFunction(([id, p]) => (document.querySelector(`[data-testid="${id}"]`) as HTMLElement | null)?.dataset.phase === p, [testId, phase] as const, { timeout, polling: 10 });
const finalScore = async (page: Page) => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, ""));

test("Pour: fill eight glasses by holding to pour", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "pour");
  const stage = page.getByTestId("pour-stage");
  for (let i = 0; i < 8; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await phaseIs(page, "pour-stage", "ready");
    const ms = Number(await stage.getAttribute("data-hold-ms"));
    const box = (await stage.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(ms);
    await page.mouse.up();
    await phaseIs(page, "pour-stage", "reveal");
    await expect(page.getByTestId("estimation-verdict")).toBeVisible();
    await page.getByRole("button", { name: /Next glass|See results/ }).click();
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(400);
});

test("Midway: mark ten points along lines, arcs and loops", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "midway");
  const stage = page.getByTestId("midway-stage");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await phaseIs(page, "midway-stage", "ask");
    const frac = Number(await stage.getAttribute("data-frac"));
    const pt = await page.evaluate((f) => {
      const svg = document.querySelector('[data-testid="midway-board"]') as SVGSVGElement;
      const path = svg.querySelector("path") as SVGPathElement;
      const q = path.getPointAtLength(path.getTotalLength() * f);
      const m = svg.getScreenCTM()!;
      return { x: q.x * m.a + m.e, y: q.y * m.d + m.f };
    }, frac);
    // Press a little off, slide onto the spot, let go.
    await page.mouse.move(pt.x + 8, pt.y + 5);
    await page.mouse.down();
    await page.mouse.move(pt.x, pt.y, { steps: 4 });
    await page.mouse.up();
    await phaseIs(page, "midway-stage", "reveal");
    await page.getByRole("button", { name: /Next line|See results/ }).click();
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(1000);
});

test("Eclipse: tap when the hidden ball crosses the line", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "eclipse");
  const stage = page.getByTestId("eclipse-stage");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await phaseIs(page, "eclipse-stage", "run");
    const t0 = Date.now();
    const ms = Number(await stage.getAttribute("data-target-ms"));
    if (i === 4) {
      // Never tap: the round times out as a miss.
      await phaseIs(page, "eclipse-stage", "reveal", ms + 3000);
    } else {
      await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0)));
      await stage.click();
      // The tap's own click must not skip the reveal.
      await page.waitForTimeout(250);
      await expect(stage).toHaveAttribute("data-phase", "reveal");
    }
    await expect(page.getByTestId("estimation-verdict")).toBeVisible();
    await page.getByRole("button", { name: /Next ball|See results/ }).click();
  }
  await results(page);
});

test("Blend: guess the violet share of eight fields", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "blend");
  const stage = page.getByTestId("blend-stage");
  for (let i = 0; i < 8; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await phaseIs(page, "blend-stage", "guess", 6000);
    const pct = Math.round(Number(await stage.getAttribute("data-percent")));
    await page.getByTestId("blend-slider").fill(String(pct === 50 ? 51 : pct));
    await page.getByRole("button", { name: /^Lock in/ }).click();
    await phaseIs(page, "blend-stage", "reveal");
    await page.getByRole("button", { name: /Next field|See results/ }).click();
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(1200);
});

test("Yardstick: draw eight lines to length", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "yardstick");
  const stage = page.getByTestId("yardstick-stage");
  for (let i = 0; i < 8; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await phaseIs(page, "yardstick-stage", "ask");
    const len = Number(await stage.getAttribute("data-target"));
    const [a, b] = await page.evaluate((l) => {
      const svg = document.querySelector('[data-testid="yardstick-board"]') as SVGSVGElement;
      const px = Number(svg.dataset.px);
      const py = Number(svg.dataset.py);
      const dir = Number(svg.dataset.dir);
      const m = svg.getScreenCTM()!;
      const f = (x: number, y: number) => ({ x: x * m.a + m.e, y: y * m.d + m.f });
      return [f(px + Math.cos(dir) * 4, py + Math.sin(dir) * 4), f(px + Math.cos(dir) * l, py + Math.sin(dir) * l)];
    }, len);
    await page.mouse.move(a!.x, a!.y);
    await page.mouse.down();
    await page.mouse.move(b!.x, b!.y, { steps: 6 });
    await page.mouse.up();
    await page.getByTestId("yardstick-lock").click();
    await phaseIs(page, "yardstick-stage", "reveal");
    await page.getByRole("button", { name: /Next line|See results/ }).click();
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(1000);
});
