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

test("Ricochet: track the ball for gems, then let three go", async ({ page, isMobile }) => {
  await start(page, "ricochet");
  const field = page.getByTestId("ricochet-field");
  await expect(field).toHaveAttribute("data-ball", /\d/);
  const box = (await field.boundingBox())!;
  // Track the ball from inside the page, every frame: a round trip per move is too slow on CI runners.
  await field.evaluate((el) => {
    const loop = () => {
      const round = document.querySelector('[data-testid="round"]')?.textContent;
      if (round !== "0") return;
      const [bx, gx, gy] = (el.getAttribute("data-ball") ?? "50,50,40").split(",").map(Number) as [number, number, number];
      const r = el.getBoundingClientRect();
      // Aim: the paddle offset sets the bounce angle (up to 62° at the edge, paddle 22 wide, at y 126).
      const angle = Math.atan2(gx - bx, 126 - gy);
      const off = Math.max(-0.85, Math.min(0.85, angle / ((62 * Math.PI) / 180)));
      const x = bx - off * 11;
      el.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientX: r.x + (x / 100) * r.width, clientY: r.y + r.height * 0.9 }));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  await page.waitForTimeout(1500);
  await shot(page, "ricochet-play", isMobile);
  await expect(page.getByTestId("round")).not.toHaveText("0", { timeout: 40_000 });
  expect(Number(await page.getByTestId("round").textContent())).toBeGreaterThanOrEqual(1);
  await field.dispatchEvent("pointermove", { clientX: box.x + 2, clientY: box.y + box.height * 0.9 });
  await expect(page.getByText("Game over")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});
