import { expect, type Page, test } from "@playwright/test";

/*
 * The five newer arcade games: a small in-page bot reads the game's own pilot hint
 * from data attributes, plays well for a while, then lets the run end and we check
 * the results screen.
 */
const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByTestId(id)).toBeVisible({ timeout: 30_000 });
}
async function results(page: Page, timeout = 60_000) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout });
}
type Win = { __bot?: boolean };
const stopBot = (page: Page) => page.evaluate(() => ((window as Win).__bot = false));

test("Grapple: climb with the tether, then let the mist win", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "grapple");
  await page.getByTestId("grapple-field").evaluate((el) => {
    (window as Win).__bot = true;
    const field = el.parentElement!;
    let held = false;
    const loop = () => {
      if (!(window as Win).__bot) {
        if (held) field.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
        return;
      }
      const want = el.getAttribute("data-pilot") === "hold";
      if (want !== held) field.dispatchEvent(new PointerEvent(want ? "pointerdown" : "pointerup", { bubbles: true }));
      held = want;
      requestAnimationFrame(loop);
    };
    loop();
  });
  await expect.poll(async () => Number(await page.getByTestId("round").textContent()), { timeout: 40_000 }).toBeGreaterThan(60);
  await shot(page, "grapple-play", isMobile);
  await stopBot(page);
  // Short taps only: no climbing, so the mist catches up.
  const field = page.getByTestId("grapple-field");
  for (let i = 0; i < 200 && !(await page.getByTestId("final-score").isVisible()); i++) {
    if ((await field.getAttribute("data-frozen")) === "1") await page.keyboard.press("Space");
    await page.waitForTimeout(250);
  }
  await results(page);
});

test("Bounce: keep the ball up with pads and collect gems, then let it drop", async ({ page, isMobile }) => {
  test.setTimeout(150_000);
  await start(page, "bounce");
  await page.getByTestId("bounce-field").evaluate((el) => {
    (window as Win).__bot = true;
    const key: Record<string, string> = { "-1": "ArrowLeft", "0": "ArrowUp", "1": "ArrowRight" };
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
    const loop = () => {
      if (!(window as Win).__bot) return;
      const k = el.getAttribute("data-pilot");
      if (k) window.dispatchEvent(new KeyboardEvent("keydown", { key: key[k] }));
      setTimeout(loop, 30);
    };
    loop();
  });
  await expect.poll(async () => Number(await page.getByTestId("round").textContent()), { timeout: 60_000 }).toBeGreaterThanOrEqual(2);
  await shot(page, "bounce-play", isMobile);
  await stopBot(page);
  await results(page, 90_000);
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, ""))).toBeGreaterThan(0);
});

test("Tilt: roll the marble through the holes until time runs out", async ({ page, isMobile }) => {
  test.setTimeout(200_000);
  await start(page, "tilt");
  await page.getByTestId("tilt-field").evaluate((el) => {
    (window as Win).__bot = true;
    const field = el.parentElement!;
    const r = field.getBoundingClientRect();
    const ox = r.left + r.width / 2;
    const oy = r.top + r.height / 2;
    field.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: ox, clientY: oy, pointerId: 7 }));
    const loop = () => {
      if (!(window as Win).__bot) {
        field.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 7 }));
        return;
      }
      const [x, y] = (el.getAttribute("data-pilot") ?? "0,0").split(",").map(Number) as [number, number];
      field.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: ox + x * 34, clientY: oy + y * 34, pointerId: 7 }));
      requestAnimationFrame(loop);
    };
    loop();
  });
  await expect(page.getByTestId("tilt-field")).toHaveAttribute("data-board", "2", { timeout: 60_000 });
  await shot(page, "tilt-play", isMobile);
  await results(page, 120_000);
  await stopBot(page);
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, ""))).toBeGreaterThan(100);
});

test("Lantern: walk down a floor, then let the oil run out", async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  await start(page, "lantern");
  await page.getByTestId("lantern-field").evaluate((el) => {
    (window as Win).__bot = true;
    const key = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
    const loop = () => {
      if (!(window as Win).__bot) return;
      const d = el.getAttribute("data-pilot");
      if (d) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: key[Number(d)] }));
        window.dispatchEvent(new KeyboardEvent("keyup", { key: key[Number(d)] }));
      }
      setTimeout(loop, 40);
    };
    loop();
  });
  await expect(page.getByTestId("lantern-field")).toHaveAttribute("data-floor", "2", { timeout: 60_000 });
  await page.waitForTimeout(1500);
  await shot(page, "lantern-play", isMobile);
  await stopBot(page);
  await results(page, 90_000);
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, ""))).toBeGreaterThan(80);
});

test("Herd: drive the wisps into the ring through all four meadows", async ({ page, isMobile }) => {
  test.setTimeout(200_000);
  await start(page, "herd");
  await page.getByTestId("herd-field").evaluate((el) => {
    (window as Win).__bot = true;
    const field = el.parentElement!;
    const loop = () => {
      if (!(window as Win).__bot) return;
      const p = el.getAttribute("data-pilot");
      if (p) {
        const [x, y] = p.split(",").map(Number) as [number, number];
        const r = field.getBoundingClientRect();
        field.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: r.left + (x / 100) * r.width, clientY: r.top + (y / 140) * r.height }));
      }
      requestAnimationFrame(loop);
    };
    loop();
  });
  await expect(page.getByText(/[1-9] of \d+ in the ring/)).toBeVisible({ timeout: 30_000 });
  await shot(page, "herd-play", isMobile);
  await results(page, 150_000);
  await stopBot(page);
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, ""))).toBeGreaterThan(100);
});
