import { expect, type Page, test } from "@playwright/test";

/* The five new arcade games: play a little well, then lose, and reach the results. */
const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
type Win = { __bot?: boolean };

test("Coil: steer toward a gem, then crash into a wall", async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await start(page, "coil");
  const field = page.getByTestId("coil-field");
  await expect(field).toHaveAttribute("data-gem", /\d/);
  // Greedy steering from inside the page: turn toward the gem on the axis that differs.
  await field.evaluate((el) => {
    (window as Win).__bot = true;
    const opposite: Record<string, string> = { up: "down", down: "up", left: "right", right: "left" };
    const key: Record<string, string> = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
    const loop = () => {
      if (!(window as Win).__bot) return;
      const [hx, hy] = (el.getAttribute("data-head") ?? "0,0").split(",").map(Number) as [number, number];
      const [gx, gy] = (el.getAttribute("data-gem") ?? "0,0").split(",").map(Number) as [number, number];
      const dir = el.getAttribute("data-dir") ?? "right";
      const want = gx > hx ? "right" : gx < hx ? "left" : gy > hy ? "down" : "up";
      const d = want === opposite[dir] ? (gy > hy ? "down" : "up") : want;
      if (d !== dir) window.dispatchEvent(new KeyboardEvent("keydown", { key: key[d] }));
      setTimeout(loop, 30);
    };
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    loop();
  });
  await expect(page.getByTestId("round")).not.toHaveText("0", { timeout: 20_000 });
  await shot(page, "coil-play", isMobile);
  await field.evaluate(() => ((window as Win).__bot = false));
  await expect(page.getByText("Crashed")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Flutter: flap through the first gaps, then drop", async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await start(page, "flutter");
  const field = page.getByTestId("flutter-field");
  await field.evaluate((el) => {
    (window as Win).__bot = true;
    const parent = el.parentElement!;
    const loop = () => {
      if (!(window as Win).__bot) return;
      const y = Number(el.getAttribute("data-y"));
      const gap = Number(el.getAttribute("data-gap") || 70);
      if (y > gap + 3) parent.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      setTimeout(loop, 90);
    };
    parent.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    loop();
  });
  await expect(page.getByTestId("round")).not.toHaveText("0", { timeout: 20_000 });
  await shot(page, "flutter-play", isMobile);
  await field.evaluate(() => ((window as Win).__bot = false));
  await expect(page.getByText("Crashed")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Shatter: swipe through gems, then let them fall", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await start(page, "shatter");
  const field = page.getByTestId("shatter-field");
  await field.evaluate((el) => {
    (window as Win).__bot = true;
    const parent = el.parentElement!;
    const loop = () => {
      if (!(window as Win).__bot) return;
      const r = parent.getBoundingClientRect();
      const gems = (el.getAttribute("data-things") ?? "")
        .split(" ")
        .filter((t) => t && !t.startsWith("bomb"))
        .map((t) => t.split(":")[1]!.split(",").map(Number) as [number, number])
        .filter(([, y]) => y > 10 && y < 125);
      const g = gems[0];
      if (g) {
        const px = r.x + (g[0] / 100) * r.width;
        const py = r.y + (g[1] / 140) * r.height;
        const ev = (type: string, dx: number) => parent.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: px + dx, clientY: py }));
        ev("pointerdown", -30);
        ev("pointermove", 0);
        ev("pointermove", 30);
        ev("pointerup", 30);
      }
      setTimeout(loop, 50);
    };
    loop();
  });
  await expect(page.getByTestId("round")).not.toHaveText("0", { timeout: 20_000 });
  await shot(page, "shatter-play", isMobile);
  await field.evaluate(() => ((window as Win).__bot = false));
  await expect(page.getByText("Out of lives")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Putt: putt toward the cup until the course is done", async ({ page, isMobile }) => {
  test.setTimeout(240_000);
  await start(page, "putt");
  const field = page.getByTestId("putt-field");
  await expect(field).toHaveAttribute("data-cup", /\d/);
  // Aim straight at the cup with a pull that grows with distance, from inside the page.
  await field.evaluate((el) => {
    const parent = el.parentElement!;
    let wait = 0;
    const loop = () => {
      if (!el.isConnected) return;
      if (el.getAttribute("data-moving") === "0" && Date.now() > wait) {
        const [bx, by] = el.getAttribute("data-ball")!.split(",").map(Number) as [number, number];
        const [cx, cy] = el.getAttribute("data-cup")!.split(",").map(Number) as [number, number];
        const d = Math.hypot(cx - bx, cy - by);
        const pull = Math.min(34, 6 + d * 0.3);
        const r = parent.getBoundingClientRect();
        const sx = r.x + r.width / 2;
        const sy = r.y + r.height / 2;
        const ex = sx - (((cx - bx) / d) * pull * r.width) / 100;
        const ey = sy - (((cy - by) / d) * pull * r.height) / 140;
        parent.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: sx, clientY: sy }));
        parent.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: ex, clientY: ey }));
        parent.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: ex, clientY: ey }));
        wait = Date.now() + 250;
      }
      setTimeout(loop, 60);
    };
    loop();
  });
  await expect(field).toHaveAttribute("data-moving", "1", { timeout: 5000 });
  await shot(page, "putt-roll", isMobile);
  await expect(page.locator("[aria-label='Scorecard'] [data-state='ok'], [aria-label='Scorecard'] [data-state='good'], [aria-label='Scorecard'] [data-state='bad'], [aria-label='Scorecard'] [data-state='ace']").first()).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 200_000 });
});

test("Stick: throw into gaps to clear a wheel, then throw blindly", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await start(page, "stick");
  const field = page.getByTestId("stick-field");
  await expect(field).toHaveAttribute("data-stage", "1");
  await field.evaluate((el) => {
    (window as Win).__bot = true;
    let next = 0;
    const loop = () => {
      if (!(window as Win).__bot) return;
      if (el.getAttribute("data-safe") === "1" && Date.now() > next) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
        next = Date.now() + 220;
      }
      requestAnimationFrame(loop);
    };
    loop();
  });
  await expect(field).toHaveAttribute("data-stage", "2", { timeout: 30_000 });
  await shot(page, "stick-play", isMobile);
  await field.evaluate(() => ((window as Win).__bot = false));
  const box = (await field.boundingBox())!;
  for (let i = 0; i < 80 && !(await page.getByText("Out of lives").isVisible()); i++) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.8);
    await page.waitForTimeout(60);
  }
  await expect(page.getByText("Out of lives")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});
