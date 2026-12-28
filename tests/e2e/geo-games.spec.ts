import { expect, type Page, test } from "@playwright/test";
import atlas from "../../src/games/data/atlas.json" with { type: "json" };

const ATLAS = atlas as { name: string; label: string; cont: string; area: number; nb: string[] }[];

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string, clock = false) {
  if (clock) await page.clock.install();
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
const byLabel = new Map(ATLAS.map((c) => [c.label, c]));

/** A screen point where the map really shows this country (not a neighbour on top of its box). */
async function pointOn(page: Page, name: string) {
  return page.evaluate((n) => {
    const el = document.querySelector(`[data-testid="borders-map"] path[data-name="${CSS.escape(n)}"]`) as SVGGraphicsElement | null;
    const svg = document.querySelector('[data-testid="borders-map"]')!.getBoundingClientRect();
    if (!el) return null;
    const b = el.getBoundingClientRect();
    const x0 = Math.max(b.left, svg.left + 2), x1 = Math.min(b.right, svg.right - 2);
    const y0 = Math.max(b.top, svg.top + 2), y1 = Math.min(b.bottom, svg.bottom - 2);
    for (let k = 0; k < 900; k++) {
      const x = x0 + ((k % 30) + 0.5) * ((x1 - x0) / 30);
      const y = y0 + (Math.floor(k / 30) + 0.5) * ((y1 - y0) / 30);
      if (document.elementFromPoint(x, y) === el) return { x, y };
    }
    return null;
  }, name);
}

test("Borders: tap a country's neighbours on the map, wrong taps cost a life", async ({ page, isMobile }) => {
  await start(page, "borders");
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await page.waitForTimeout(800); // camera move
    const label = (await page.locator("main b").filter({ hasNotText: /^$/ }).first().textContent())!;
    const c = byLabel.get(label.trim())!;
    const need = c.nb.map((n) => ATLAS.find((x) => x.name === n)!).filter((n) => n.area >= 9000);
    if (r === 1) {
      // One wrong tap first: the country itself is ignored, a far country is a miss.
      const far = ATLAS.find((x) => x.name !== c.name && !c.nb.includes(x.name) && x.area > 100_000);
      const p = far && (await pointOn(page, far.name));
      if (p) {
        await page.mouse.click(p.x, p.y);
        await expect(page.getByTestId("borders-count").locator("[data-lost]")).toHaveCount(1);
      }
    }
    for (const [k, n] of need.entries()) {
      const p = await pointOn(page, n.name);
      if (!p) continue;
      await page.mouse.click(p.x, p.y);
      if (r === 1 && k === 1) await shot(page, "borders-find", isMobile);
    }
    await expect(page.getByRole("button", { name: r < 6 ? /^Next/ : /^See results/ })).toBeVisible({ timeout: 30_000 });
    if (r === 1) await shot(page, "borders-reveal", isMobile);
    await page.getByRole("button", { name: r < 6 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
  // Every neighbour was found in every round, so the (counting-up) total ends well above 2,000.
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 8000 }).toBeGreaterThan(2000);
});

test("Nearer: pick the closer city, see both routes and distances", async ({ page, isMobile }) => {
  await start(page, "nearer");
  for (let r = 1; r <= 10; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (r === 1) await shot(page, "nearer-ask", isMobile);
    await page.locator('button[data-state="idle"]').first().click();
    await expect(page.locator('button[data-state="answer"]')).toHaveCount(1);
    await expect(page.getByText(/ km$/).first()).toBeVisible();
    if (r === 1) {
      await page.waitForTimeout(900);
      await shot(page, "nearer-reveal", isMobile);
    }
    await page.getByRole("button", { name: r < 10 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Heading: drag the needle, lock in, see the true heading", async ({ page, isMobile }) => {
  await start(page, "heading");
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await expect(page.getByRole("button", { name: "Lock in" })).toBeDisabled();
    const dial = page.getByTestId("heading-dial");
    const b = (await dial.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.1);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.9, b.y + b.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(dial).toHaveAttribute("aria-valuenow", /^(8\d|9\d)$/);
    if (r === 1) await shot(page, "heading-aim", isMobile);
    await page.getByRole("button", { name: "Lock in" }).click();
    await expect(page.getByText(/km · \d+°/)).toBeVisible();
    if (r === 1) {
      await page.waitForTimeout(900);
      await shot(page, "heading-reveal", isMobile);
    }
    await page.getByRole("button", { name: r < 6 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Due North: tap three cities, the fourth fills in, latitudes revealed", async ({ page, isMobile }) => {
  await start(page, "duenorth");
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const cards = page.locator('button[data-state="idle"]');
    await cards.nth(0).click();
    await page.locator('button[data-state="placed"]').first().click(); // undo
    await expect(page.locator('button[data-state="placed"]')).toHaveCount(0);
    await cards.nth(0).click();
    await cards.nth(0).click();
    if (r === 1) await shot(page, "duenorth-order", isMobile);
    await page.locator('button[data-state="idle"]').nth(0).click();
    await expect(page.getByText(/°[NS] · #\d/).first()).toBeVisible();
    if (r === 1) {
      await page.waitForTimeout(700);
      await shot(page, "duenorth-reveal", isMobile);
    }
    await page.getByRole("button", { name: r < 6 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Continental: sort countries for 45 seconds, map gets painted", async ({ page, isMobile }) => {
  await start(page, "continental", true);
  for (let k = 0; k < 8; k++) {
    const label = (await page.getByTestId("continental-country").textContent())!.trim();
    const cont = byLabel.get(label)!.cont;
    const short = cont.replace("North America", "N. America").replace("South America", "S. America");
    await page.getByRole("button", { name: new RegExp(short) }).click();
    await page.clock.runFor(100);
  }
  await expect(page.getByTestId("round")).toHaveText("8");
  await expect(page.locator("path[data-painted]")).toHaveCount(8);
  await shot(page, "continental-play", isMobile);
  // A wrong answer freezes the pads and names the right continent.
  const label = (await page.getByTestId("continental-country").textContent())!.trim();
  const wrong = byLabel.get(label)!.cont === "Asia" ? "Europe" : "Asia";
  await page.getByRole("button", { name: new RegExp(`${wrong}$`) }).click();
  await expect(page.getByText(new RegExp(`is in `))).toBeVisible();
  await shot(page, "continental-miss", isMobile);
  await page.clock.fastForward(46_000);
  await page.clock.runFor(4000);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
});

test("Borders: zoom in with the + button, drag doesn't count as a tap", async ({ page }) => {
  await start(page, "borders");
  const map = page.getByTestId("borders-map");
  const before = await map.getAttribute("viewBox");
  await page.waitForTimeout(900);
  const width = async () => Number((await map.getAttribute("viewBox"))!.split(" ")[2]);
  const base = await width();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(width).toBeLessThan(base * 0.7);
  await page.waitForTimeout(800); // until the camera stands still
  const zoomed = await map.getAttribute("viewBox");
  const b = (await map.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 80, b.y + b.height / 2 + 40, { steps: 6 });
  await page.mouse.up();
  expect(await map.getAttribute("viewBox")).not.toBe(zoomed);
  await expect(page.getByTestId("borders-count").locator("[data-lost]")).toHaveCount(0);
  await expect(page.getByTestId("borders-count")).toContainText("0");
  await page.getByRole("button", { name: "Zoom out" }).click();
  expect(before).toBeTruthy();
});

test("Shape Rush: name silhouettes for 45 seconds", async ({ page, isMobile }) => {
  await start(page, "shaperush", true);
  const COUNTRY_LABEL = new Map(ATLAS.map((c) => [c.name, c.label]));
  for (let k = 0; k < 6; k++) {
    const name = (await page.getByTestId("shaperush-shape").getAttribute("data-answer"))!;
    // The whole silhouette must fit inside the stage (tall countries used to spill out and get cut).
    const fit = await page.getByTestId("shaperush-shape").evaluate((svg) => {
      const a = svg.getBoundingClientRect();
      const b = svg.parentElement!.getBoundingClientRect();
      return a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.left >= b.left - 1 && a.right <= b.right + 1;
    });
    expect(fit, `${name} fits the stage`).toBe(true);
    await page.getByRole("button", { name: new RegExp(`${COUNTRY_LABEL.get(name) ?? name}$`) }).click();
    await page.clock.runFor(100);
  }
  await expect(page.getByTestId("round")).toHaveText("6");
  await shot(page, "shaperush-play", isMobile);
  await page.clock.fastForward(46_000);
  await page.clock.runFor(4000);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
});

test("Capital Run: eight hops across borders", async ({ page, isMobile }) => {
  await start(page, "capitalrun");
  for (let r = 1; r <= 8; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (r === 1) await shot(page, "capitalrun-ask", isMobile);
    await page.locator('button[data-state="idle"]').first().click();
    await expect(page.locator('button[data-state="answer"]')).toHaveCount(1);
    if (r === 2) {
      await page.waitForTimeout(900);
      await shot(page, "capitalrun-reveal", isMobile);
    }
    await page.getByRole("button", { name: r < 8 ? /^Next hop/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Local Time: pick the time in the other city, clocks reveal it", async ({ page, isMobile }) => {
  await start(page, "localtime");
  for (let r = 1; r <= 8; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (r === 1) await shot(page, "localtime-ask", isMobile);
    await page.locator('button[data-state="idle"]').first().click();
    await expect(page.locator('button[data-state="answer"]')).toHaveCount(1);
    await expect(page.getByText(/^[+−]\d+ h/)).toBeVisible();
    if (r === 7) {
      await page.waitForTimeout(1000);
      await shot(page, "localtime-reveal", isMobile);
    }
    await page.getByRole("button", { name: r < 8 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});
