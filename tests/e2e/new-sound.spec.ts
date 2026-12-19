import { expect, type Page, test } from "@playwright/test";

/*
 * The five new Sound & Rhythm games. Audio may not play in a headless browser, so the games expose
 * what the ear would hear as data-attributes (answers, note times, when the change happens).
 */

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
}
const finalScore = async (page: Page) => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, ""));

test("Lanes: play the whole song on the beat", async ({ page, isMobile }) => {
  test.setTimeout(150_000);
  await start(page, "lanes");
  const field = page.getByTestId("lanes-field");
  await page.getByRole("button", { name: /Tap to start the song/ }).click();
  await expect(field).toHaveAttribute("data-phase", "play");
  // An in-page player: tap each lane as its note reaches the line (the note times are in data-t).
  await page.evaluate(() => {
    const f = document.querySelector<HTMLElement>("[data-testid=lanes-field]")!;
    const done = new Set<Element>();
    const loop = () => {
      const zero = Number(f.dataset.zero);
      if (zero) {
        const now = performance.now() - zero;
        for (const n of f.querySelectorAll<HTMLElement>("[data-t]")) {
          if (done.has(n)) continue;
          const t = Number(n.dataset.t);
          if (now >= t - 10 && now < t + 100) {
            done.add(n);
            f.querySelector(`[data-testid=lanes-lane-${n.dataset.lane}]`)!.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
          }
        }
      }
      if (f.dataset.phase !== "done") requestAnimationFrame(loop);
    };
    loop();
  });
  await page.waitForTimeout(12_000);
  await shot(page, "lanes-play", isMobile);
  expect(Number(await field.getAttribute("data-combo"))).toBeGreaterThan(10);
  await expect(page.getByTestId("lanes-end")).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId("lanes-end")).toContainText(/combo|perfect/i);
  await shot(page, "lanes-end", isMobile);
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(1500);
});

test("Contour: pick the right shape, then lose three lives", async ({ page, isMobile }) => {
  await start(page, "contour");
  await page.getByRole("button", { name: /Tap to hear the first tune/ }).click();
  const grid = page.getByTestId("contour-grid");
  for (let i = 0; i < 6; i++) {
    await expect(grid).toHaveAttribute("data-phase", "answer", { timeout: 10_000 });
    const a = Number(await grid.getAttribute("data-answer"));
    await page.getByTestId(`contour-option-${i < 3 ? a : (a + 1) % 4}`).click();
    await expect(grid).toHaveAttribute("data-result", i < 3 ? "right" : "wrong");
    if (i === 0) await shot(page, "contour-right", isMobile);
    if (i === 3) await shot(page, "contour-wrong", isMobile);
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThanOrEqual(300);
});

test("Note Count: exact, off by one, then out", async ({ page, isMobile }) => {
  await start(page, "notecount");
  await page.getByRole("button", { name: /Tap to hear the first burst/ }).click();
  const stage = page.getByTestId("notecount-stage");
  const plan = ["right", "right", "near", "right", "wrong", "wrong", "wrong"] as const;
  for (const [i, want] of plan.entries()) {
    await expect(page.locator("button[data-testid^=notecount-]:not([disabled])").first()).toBeVisible({ timeout: 10_000 });
    const c = Number(await stage.getAttribute("data-count"));
    const guess = want === "right" ? c : want === "near" ? (c === 9 ? 8 : c + 1) : c <= 4 ? c + 3 : c - 3;
    await page.getByTestId(`notecount-${guess}`).click();
    await expect(stage).toHaveAttribute("data-result", want);
    if (i === 0) await shot(page, "notecount-right", isMobile);
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThanOrEqual(340);
});

test("Rush or Drag: right answers make the change smaller", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "rushdrag");
  await page.getByRole("button", { name: /Tap to start the groove/ }).click();
  const stage = page.getByTestId("rushdrag-stage");
  const changes: string[] = [];
  for (let i = 0; i < 6; i++) {
    await expect(stage).toHaveAttribute("data-phase", "listen", { timeout: 12_000 });
    changes.push((await page.getByText(/^Change/).textContent())!);
    const d = (await stage.getAttribute("data-dir"))!;
    const pick = i < 3 ? d : d === "rush" ? "drag" : "rush";
    await page.getByTestId(`rushdrag-${pick}`).click();
    await expect(stage).toHaveAttribute("data-result", i < 3 ? "right" : "wrong");
    if (i === 0) await shot(page, "rushdrag-reveal", isMobile);
  }
  expect(changes.slice(0, 4)).toEqual(["Change 14%", "Change 10.5%", "Change 7.9%", "Change 5.9%"]);
  await results(page);
});

test("Odd Beat: catch the change, then jump the gun", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "oddbeat");
  const stage = page.getByTestId("oddbeat-stage");
  const pad = page.getByTestId("oddbeat-pad");
  await pad.dispatchEvent("pointerdown");
  for (let i = 0; i < 5; i++) {
    await expect(stage).toHaveAttribute("data-phase", "loop", { timeout: 10_000 });
    const zero = Number(await stage.getAttribute("data-zero"));
    const change = Number(await stage.getAttribute("data-change"));
    const at = i < 2 ? zero + change + 300 : zero + 400;
    await page.evaluate((t) => new Promise<void>((done) => {
      const wait = () => (performance.now() >= t ? done() : requestAnimationFrame(wait));
      wait();
    }), at);
    await pad.dispatchEvent("pointerdown");
    await expect(stage).toHaveAttribute("data-result", i < 2 ? "caught" : "early");
    if (i === 0) await shot(page, "oddbeat-caught", isMobile);
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(300);
});
