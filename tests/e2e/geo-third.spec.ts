import { expect, type Page, test } from "@playwright/test";
import atlas from "../../src/games/data/atlas.json" with { type: "json" };
import crossing from "../../src/games/data/crossing.json" with { type: "json" };

/** Antipode, Crossing, Drop In, Flipped, Landlocked: played through like a person would. */

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string, clock = false) {
  if (clock) await page.clock.install();
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
const LABEL = new Map((atlas as { name: string; label: string }[]).map((c) => [c.label, c.name]));
const LINES = crossing as { label: string; yes: string[] }[];

/** Screen position of a point given in an SVG's own units. */
async function toScreen(page: Page, testId: string, x: number, y: number) {
  return page.getByTestId(testId).evaluate((svg: SVGSVGElement, [x, y]) => {
    const p = svg.createSVGPoint();
    p.x = x;
    p.y = y;
    const q = p.matrixTransform(svg.getScreenCTM()!);
    return { x: q.x, y: q.y };
  }, [x, y] as const);
}

test("Antipode: tap the far side of the globe for six cities", async ({ page, isMobile }) => {
  await start(page, "antipode");
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const [x, y] = (await page.getByTestId("antipode-map").getAttribute("data-anti"))!.split(",").map(Number);
    if (r === 1) await shot(page, "antipode-ask", isMobile);
    else if (isMobile) await page.waitForTimeout(700); // the map glides back to the whole world
    let p = await toScreen(page, "antipode-map", x!, y!);
    await page.mouse.click(p.x, p.y);
    if (isMobile) {
      await page.waitForTimeout(800); // first tap zooms in
      p = await toScreen(page, "antipode-map", x!, y!);
      await page.mouse.click(p.x, p.y);
    }
    await page.getByRole("button", { name: "Lock in" }).click();
    await expect(page.getByText(/^(Bullseye|Close)$/)).toBeVisible();
    if (r === 1) {
      await page.waitForTimeout(900);
      await shot(page, "antipode-reveal", isMobile);
    }
    await page.getByRole("button", { name: r < 6 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 8000 }).toBeGreaterThan(3000);
});

test("Crossing: pick every country the line passes over", async ({ page, isMobile }) => {
  await start(page, "crossing");
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const label = (await page.locator("main b, [class*=title] b").filter({ hasText: /meridian|parallel|Equator|Tropic|Circle|→/i }).first().textContent())!.trim();
    const line = LINES.find((l) => l.label === label)!;
    expect(line, label).toBeTruthy();
    const opts = page.getByTestId("crossing-opt");
    await expect(opts).toHaveCount(6);
    for (let k = 0; k < 6; k++) {
      const text = (await opts.nth(k).textContent())!.replace(/^\d/, "").trim();
      if (line.yes.includes(LABEL.get(text) ?? text)) await opts.nth(k).click();
    }
    if (r === 3) await shot(page, "crossing-ask", isMobile);
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText(/150 perfect/)).toBeVisible();
    if (r === 3) {
      await page.waitForTimeout(600);
      await shot(page, "crossing-reveal", isMobile);
    }
    await page.getByRole("button", { name: r < 6 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Drop In: drag each country back into its place", async ({ page, isMobile }) => {
  await start(page, "dropin");
  for (let r = 1; r <= 7; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await page.waitForTimeout(800); // camera move
    const map = page.getByTestId("dropin-map");
    const [tx, ty] = (await map.getAttribute("data-target"))!.split(",").map(Number);
    const [ax, ay] = (await map.getAttribute("data-at"))!.split(",").map(Number);
    const a = await toScreen(page, "dropin-map", ax!, ay!);
    const b = await toScreen(page, "dropin-map", tx!, ty!);
    const box = (await map.boundingBox())!;
    // Drag from the middle of the map, not from the piece itself.
    const sx = box.x + box.width / 2, sy = box.y + box.height / 2;
    if (isMobile) {
      // Touch drag through pointer events.
      await map.dispatchEvent("pointerdown", { pointerId: 7, clientX: sx, clientY: sy, isPrimary: true, pointerType: "touch" });
      await map.dispatchEvent("pointermove", { pointerId: 7, clientX: sx + (b.x - a.x) / 2, clientY: sy + (b.y - a.y) / 2, pointerType: "touch" });
      await map.dispatchEvent("pointermove", { pointerId: 7, clientX: sx + (b.x - a.x), clientY: sy + (b.y - a.y), pointerType: "touch" });
      await map.dispatchEvent("pointerup", { pointerId: 7, clientX: sx + (b.x - a.x), clientY: sy + (b.y - a.y), pointerType: "touch" });
    } else {
      await page.mouse.move(sx, sy);
      await page.mouse.down();
      await page.mouse.move(sx + (b.x - a.x) / 2, sy + (b.y - a.y) / 2, { steps: 4 });
      if (r === 1) await shot(page, "dropin-drag", isMobile);
      await page.mouse.move(sx + (b.x - a.x), sy + (b.y - a.y), { steps: 4 });
      await page.mouse.up();
    }
    await page.getByRole("button", { name: "Drop" }).click();
    await expect(page.getByText(/^(Perfect fit|Snug)$/)).toBeVisible();
    if (r === 1) {
      await page.waitForTimeout(900);
      await shot(page, "dropin-reveal", isMobile);
    }
    await page.getByRole("button", { name: r < 7 ? /^Next/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Flipped: real or mirrored, twelve shapes; a wrong call shows the truth", async ({ page, isMobile }) => {
  await start(page, "flipped");
  for (let r = 1; r <= 12; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const mirrored = (await page.getByTestId("flipped-shape").getAttribute("data-mirrored")) === "true";
    if (r === 6) await shot(page, "flipped-ask", isMobile);
    const right = r !== 2;
    await page.getByRole("button", { name: (mirrored === right) ? /Mirrored$/ : /Real$/ }).click();
    await expect(page.getByText(right ? /^it was (mirrored|the real shape)/ : /^Wrong call/)).toBeVisible();
    if (r === 2) await shot(page, "flipped-wrong", isMobile);
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Landlocked: 40 seconds of coast or no coast", async ({ page, isMobile }) => {
  await start(page, "landlocked", true);
  for (let k = 0; k < 8; k++) {
    const card = page.getByTestId("landlocked-card");
    const ans = (await card.getAttribute("data-answer"))!;
    const wrong = k === 3;
    await page.getByRole("button", { name: (ans === "landlocked") !== wrong ? /Landlocked$/ : /Coast$/ }).click();
    if (wrong) {
      await expect(page.getByText(/is landlocked|has a coast/)).toBeVisible();
      await shot(page, "landlocked-wrong", isMobile);
      await page.clock.runFor(1500);
    } else await page.clock.runFor(100);
  }
  await expect(page.getByTestId("round")).toHaveText("7");
  await shot(page, "landlocked-play", isMobile);
  await page.clock.fastForward(41_000);
  await page.clock.runFor(4000);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
});
