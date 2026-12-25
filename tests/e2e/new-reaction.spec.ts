import { expect, type Page, test } from "@playwright/test";

/*
 * The five new reaction games, each played through to the results.
 * Real-time games are driven by a small bot running inside the page (a rAF loop reading the
 * data-attributes the games expose), so its timing doesn't depend on Playwright round trips.
 */

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function finalScore(page: Page, timeout = 15_000) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout });
  // Not the text: that counts up from 0 for 700 ms, so reading it once can catch it halfway.
  return Number(await page.getByTestId("final-score").getAttribute("data-score"));
}
/** Run `body` (a function source taking no arguments) every animation frame until the page navigates or the game ends. */
async function bot(page: Page, body: string) {
  await page.evaluate(`(() => { const f = ${body}; const loop = () => { try { f(); } catch (e) {} requestAnimationFrame(loop); }; requestAnimationFrame(loop); })()`);
}
const press = `(el) => el && el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }))`;

test("Whack: smash gems, leave bombs, last the clock", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "whack");
  const board = page.getByTestId("whack-board");
  await expect(board.locator('[data-kind="gem"]').first()).toBeVisible({ timeout: 8000 });
  await shot(page, "whack-gem", isMobile);
  await bot(
    page,
    `() => { const p = ${press}; const now = performance.now(); window.__wk = window.__wk || {};
      document.querySelectorAll('[data-testid=whack-board] [data-hole]').forEach((b) => {
        const k = b.getAttribute('data-kind'); const h = b.getAttribute('data-hole');
        if (k !== 'gem' && k !== 'gold') { delete window.__wk[h]; return; }
        window.__wk[h] = window.__wk[h] || now; if (now - window.__wk[h] > 280) { delete window.__wk[h]; p(b); }
      }); }`,
  );
  await expect(page.getByTestId("lives")).toHaveAttribute("data-left", "3");
  const score = await finalScore(page, 60_000);
  // Bot on a timer: a loaded CI runner smashes fewer gems; a clean run is far above this.
  expect(score).toBeGreaterThan(800);
});

test("Whack: a bomb costs a life", async ({ page }) => {
  await start(page, "whack");
  const bomb = page.getByTestId("whack-board").locator('[data-kind="bomb"]').first();
  await expect(bomb).toBeVisible({ timeout: 20_000 });
  await bomb.dispatchEvent("pointerdown");
  await expect(page.getByTestId("lives")).toHaveAttribute("data-left", "2");
});

test("Count Up: four boards in order, including the reshuffle", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "countup");
  const board = page.getByTestId("countup-board");
  const sizes = [9, 16, 25, 16];
  for (let b = 0; b < sizes.length; b++) {
    await expect(board).toHaveAttribute("data-board", String(b), { timeout: 8000 });
    await expect(board).toHaveAttribute("data-phase", "play", { timeout: 8000 });
    for (let n = 1; n <= sizes[b]!; n++) {
      // One wrong tap on the first board, to see the miss.
      if (b === 0 && n === 3) {
        await board.locator('[data-n="7"]').dispatchEvent("pointerdown");
        await shot(page, "countup-wrong", isMobile);
      }
      await expect(board).toHaveAttribute("data-next", String(n));
      await board.locator(`[data-n="${n}"]`).dispatchEvent("pointerdown");
      if (b === 2 && n === 12) await shot(page, "countup-noisy", isMobile);
    }
  }
  expect(await finalScore(page)).toBeGreaterThan(66 * 20);
});

test("Arrows: follow the middle, then the glow", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "arrows");
  const arena = page.getByTestId("arrows-arena");
  let sawGlow = false;
  for (let i = 0; i < 36; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    await expect(arena).toHaveAttribute("data-phase", "show", { timeout: 8000 });
    const answer = (await arena.getAttribute("data-answer"))!;
    if ((await arena.getAttribute("data-rule")) === "glow" && !sawGlow) {
      sawGlow = true;
      await shot(page, "arrows-glow", isMobile);
    }
    const dir = i === 4 ? (answer === "left" ? "right" : "left") : answer;
    await page.locator(`[data-dir="${dir}"]`).dispatchEvent("pointerdown");
  }
  expect(sawGlow).toBe(true);
  expect(await finalScore(page)).toBeGreaterThan(30 * 35);
});

test("Twins: slam every twin, nothing else", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "twins");
  const arena = page.getByTestId("twins-arena");
  await expect(arena).toHaveAttribute("data-flip", "0", { timeout: 8000 });
  await bot(
    page,
    `() => { const a = document.querySelector('[data-testid=twins-arena]'); if (!a) return;
      if (window.__tf !== a.dataset.flip) { window.__tf = a.dataset.flip; window.__tat = performance.now(); window.__td = false; }
      if (!window.__td && a.dataset.match === 'true' && performance.now() - window.__tat > 260) { window.__td = true; (${press})(a); } }`,
  );
  await expect(arena).toHaveAttribute("data-result", "hit", { timeout: 15_000 });
  await shot(page, "twins-hit", isMobile);
  const score = await finalScore(page, 90_000);
  // The bot polls on a timer, so a loaded CI runner misses a few twins; a clean run is well above this.
  expect(score).toBeGreaterThan(9 * 20);
});

test("Twins: a tap on a non-matching pair costs points", async ({ page }) => {
  await start(page, "twins");
  const arena = page.getByTestId("twins-arena");
  await expect(arena).toHaveAttribute("data-match", "false", { timeout: 8000 });
  await arena.dispatchEvent("pointerdown");
  await expect(arena).toHaveAttribute("data-result", "false");
});

test("Catch: catch the gems, dodge the rocks", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "catch");
  const field = page.getByTestId("catch-field");
  await expect(field.locator('[data-state="falling"]').first()).toBeAttached({ timeout: 8000 });
  await bot(
    page,
    `() => { const f = document.querySelector('[data-testid=catch-field]'); if (!f) return;
      const drops = [...f.querySelectorAll('[data-state=falling]')].map((d) => ({ lane: +d.dataset.lane, kind: d.dataset.kind, arrive: +d.dataset.arrive })).sort((a, b) => a.arrive - b.arrive);
      if (!drops.length) return; const next = drops.filter((d) => d.arrive === drops[0].arrive);
      const cur = +f.dataset.lane; const gem = next.find((d) => d.kind !== 'rock');
      let to = gem ? gem.lane : next.some((d) => d.lane === cur) ? (cur + 1) % 3 : cur;
      if (to !== cur) (${press})(f.querySelector('[data-lane-button="' + to + '"]')); }`,
  );
  await page.waitForTimeout(8000);
  await shot(page, "catch-play", isMobile);
  await expect(page.getByTestId("lives")).toHaveAttribute("data-left", "3");
  const score = await finalScore(page, 60_000);
  expect(score).toBeGreaterThan(15 * 60);
});
