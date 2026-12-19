import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}

test("Drift: steer through gates, then crash", async ({ page, isMobile }) => {
  await start(page, "drift");
  const field = page.getByTestId("drift-field");
  await expect(field).toHaveAttribute("data-gap", /\d/);
  const box = (await field.boundingBox())!;
  // Fly well for a while: follow the next gap.
  for (let i = 0; i < 120; i++) {
    const gap = Number(await field.getAttribute("data-gap"));
    await field.dispatchEvent("pointermove", { clientX: box.x + (gap / 100) * box.width, clientY: box.y + box.height * 0.8 });
    if (i === 70) await shot(page, "drift-play", isMobile);
    await page.waitForTimeout(100);
  }
  expect(Number(await page.getByTestId("round").textContent())).toBeGreaterThanOrEqual(4);
  // Then park against the left wall until a gate hits.
  await field.dispatchEvent("pointermove", { clientX: box.x + 1, clientY: box.y + box.height * 0.8 });
  await expect(page.getByText("Crashed")).toBeVisible({ timeout: 20_000 });
  await shot(page, "drift-crash", isMobile);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Ricochet: keep the paddle under the ball, then let the balls go", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await start(page, "ricochet");
  const field = page.getByTestId("ricochet-field");
  await expect(field).toHaveAttribute("data-bricks", /\d/);
  const bricks = Number(await field.getAttribute("data-bricks"));
  // Track the lowest ball from inside the page, every frame (a round trip per move is too slow on CI).
  await field.evaluate((el) => {
    (window as unknown as { __track: boolean }).__track = true;
    const loop = () => {
      if (!(window as unknown as { __track: boolean }).__track) return;
      const [bx] = (el.getAttribute("data-ball") || "50,100").split(",").map(Number) as [number];
      const r = el.getBoundingClientRect();
      el.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: r.x + ((bx + 3) / 100) * r.width, clientY: r.y + r.height * 0.9 }));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  await expect.poll(async () => Number(await field.getAttribute("data-bricks")), { timeout: 30_000 }).toBeLessThan(bricks);
  await shot(page, "ricochet-play", isMobile);
  expect(Number(await page.getByTestId("running-score").textContent())).toBeGreaterThan(0);
  await field.evaluate(() => ((window as unknown as { __track: boolean }).__track = false));
  const box = (await field.boundingBox())!;
  await field.dispatchEvent("pointermove", { clientX: box.x + 2, clientY: box.y + box.height * 0.9 });
  await expect(page.getByText("Game over")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});
