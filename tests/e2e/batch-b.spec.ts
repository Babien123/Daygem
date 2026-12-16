import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}

test("Sweet Spot: stop the needle in the zone ten times", async ({ page, isMobile }) => {
  await start(page, "sweetspot");
  const field = page.getByTestId("sweetspot-field");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await expect(field).toHaveAttribute("data-phase", "run");
    // Stop it from inside the page, so timing doesn't depend on the test runner.
    await page.evaluate(
      ({ miss }) =>
        new Promise<void>((done) => {
          const f = document.querySelector<HTMLElement>("[data-testid=sweetspot-field]")!;
          const n = document.querySelector<HTMLElement>("[data-testid=sweetspot-needle]")!;
          const c = Number(f.dataset.center);
          const loop = () => {
            const p = Number(n.dataset.pos ?? -1);
            const ok = miss ? p > 0 && Math.abs(p - c) > 30 : Math.abs(p - c) < 1.2;
            if (ok) {
              f.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
              return done();
            }
            requestAnimationFrame(loop);
          };
          loop();
        }),
      { miss: i === 4 },
    );
    await expect(field).toHaveAttribute("data-phase", "stopped");
    await expect(field).toHaveAttribute("data-result", i === 4 ? "miss" : /perfect|hit/);
    if (i === 0) await shot(page, "sweetspot-hit", isMobile);
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Snap: hit twenty targets", async ({ page, isMobile }) => {
  await start(page, "snap");
  const field = page.getByTestId("snap-field");
  for (let i = 0; i < 20; i++) {
    const t = page.getByTestId("snap-target");
    await expect(t).toBeVisible();
    if (i === 3) {
      // A stray tap on empty space.
      const b = (await field.boundingBox())!;
      await page.mouse.click(b.x + 4, b.y + 4);
    }
    const box = (await t.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    if (i === 14) await shot(page, "snap-play", isMobile);
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${Math.min(20, i + 2)} /`));
  }
  await expect(page.getByText(/stray tap/)).toBeVisible();
  await shot(page, "snap-done", isMobile);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Mood: name twelve chords bright or dark", async ({ page, isMobile }) => {
  await start(page, "mood");
  const stage = page.getByTestId("mood-stage");
  await page.getByRole("button", { name: /Tap to hear/ }).click();
  for (let i = 0; i < 12; i++) {
    await expect(stage).toHaveAttribute("data-phase", "answer", { timeout: 8000 });
    const ans = await stage.getAttribute("data-answer");
    const pick = i === 2 ? (ans === "major" ? "Dark" : "Bright") : ans === "major" ? "Bright" : "Dark";
    if (i === 1) await shot(page, "mood-ask", isMobile);
    await page.getByRole("button", { name: new RegExp(`^${pick}`) }).click();
    await expect(stage).toHaveAttribute("data-result", i === 2 ? "wrong" : "right");
    if (i === 2) await shot(page, "mood-wrong", isMobile);
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Clapback: tap six rhythms back", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "clapback");
  const pad = page.getByTestId("clapback-pad");
  for (let i = 0; i < 6; i++) {
    await expect(pad).toHaveAttribute("data-phase", "ready");
    await pad.click();
    if (i === 0) {
      await expect(pad).toHaveAttribute("data-phase", "listen");
      await page.waitForTimeout(1900);
      await shot(page, "clapback-listen", isMobile);
    }
    // Tap the pattern from inside the page once the tap window opens.
    await page.evaluate(
      () =>
        new Promise<void>((done) => {
          const g = document.querySelector<HTMLElement>("[data-testid=clapback-grid]")!;
          const p = document.querySelector<HTMLElement>("[data-testid=clapback-pad]")!;
          const hits = g.dataset.hits!.split(",").map(Number);
          const step = Number(g.dataset.step);
          const wait = () => {
            if (p.dataset.phase !== "tap") return requestAnimationFrame(wait);
            // "tap" opens half a beat before the first step; beats here are 2 or 4 steps.
            const sub = Number(g.dataset.sub);
            const t0 = performance.now() + (step * sub) / 2;
            for (const h of hits) setTimeout(() => p.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })), t0 + h * step - performance.now());
            setTimeout(done, t0 + hits[hits.length - 1]! * step - performance.now() + 50);
          };
          wait();
        }),
    );
    await expect(pad).toHaveAttribute("data-phase", "result", { timeout: 10_000 });
    if (i === 0) await shot(page, "clapback-result", isMobile);
    await page.getByRole("button", { name: /Next rhythm|See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
  // Most claps land when tapped on time (the score counts up, so poll).
  await expect.poll(async () => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, "")), { timeout: 5000 }).toBeGreaterThan(2500);
});

test("Orbit: hop lanes until a crash", async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await start(page, "orbit");
  const field = page.getByTestId("orbit-field");
  await expect(field).toHaveAttribute("data-lane", "0");
  await field.click();
  await expect(field).toHaveAttribute("data-lane", "1");
  await page.waitForTimeout(1200);
  await shot(page, "orbit-play", isMobile);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 60_000 });
});

test("Hopper: jump, then run until a fall", async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await start(page, "hopper");
  const field = page.getByTestId("hopper-field");
  await page.waitForTimeout(500);
  await field.click();
  await expect(field).toHaveAttribute("data-grounded", "0");
  await page.waitForTimeout(250);
  await shot(page, "hopper-jump", isMobile);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 40_000 });
});
