import { expect, type Page, test } from "@playwright/test";

/*
 * The four newer reaction games (Fuse, Junction, Parry, Tether), each played through to the results.
 * Real-time games are driven by a small bot running inside the page (a rAF loop reading the
 * data-attributes the games expose), so its timing doesn't depend on Playwright round trips.
 */

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`, { waitUntil: "domcontentloaded" });
  // Under load the first click can land before hydration and do nothing, so click until the game is up.
  await expect(async () => {
    const play = page.getByRole("button", { name: "Play", exact: true });
    if (await play.isVisible()) await play.click({ timeout: 2000 });
    await expect(page.getByTestId(id)).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 45_000 });
}
async function finalScore(page: Page, timeout = 15_000) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout });
  // The visible number counts up over ~700 ms; data-score holds the final value straight away.
  return Number(await page.getByTestId("final-score").getAttribute("data-score"));
}
/** Run `body` (a function source taking no arguments) every animation frame until the page navigates. */
async function bot(page: Page, body: string) {
  await page.evaluate(`(() => { const f = ${body}; const loop = () => { try { f(); } catch (e) {} requestAnimationFrame(loop); }; requestAnimationFrame(loop); })()`);
}
const press = `(el) => el && el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }))`;

test("Fuse: cut every fuse late in the green", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "fuse");
  const board = page.getByTestId("fuse-board");
  await expect(board.locator('[data-state="live"], [data-state="gold"]').first()).toBeVisible({ timeout: 8000 });
  await bot(
    page,
    `() => { const p = ${press}; const now = performance.now(); window.__fz = window.__fz || {};
      document.querySelectorAll('[data-testid=fuse-board] [data-slot]').forEach((b) => {
        const st = b.getAttribute('data-state'); if (st !== 'live' && st !== 'gold') return;
        const end = Number(b.getAttribute('data-ends-at')); const open = Number(b.getAttribute('data-zone-at'));
        if (window.__fz[end]) return;
        if (now >= Math.max(open + 30, end - 130)) { window.__fz[end] = 1; p(b); }
      }); }`,
  );
  await page.waitForTimeout(6000);
  await shot(page, "fuse", isMobile);
  await expect(page.getByTestId("lives")).toHaveAttribute("data-left", "3");
  const score = await finalScore(page, 70_000);
  expect(score).toBeGreaterThan(2000);
});

test("Fuse: a dud and a blown bomb", async ({ page }) => {
  test.setTimeout(60_000);
  await start(page, "fuse");
  const live = page.getByTestId("fuse-board").locator('[data-state="live"]').first();
  await expect(live).toBeVisible({ timeout: 8000 });
  await live.dispatchEvent("pointerdown");
  await expect(page.getByText("Too early")).toBeVisible();
  // Leave the rest: they blow, and three of them end the run early. Two can blow in the same moment
  // (3 lives straight to 1), so any loss will do.
  await expect(page.getByTestId("lives")).toHaveAttribute("data-left", /^[0-2]$/, { timeout: 15_000 });
  await finalScore(page, 40_000);
});

test("Junction: set both switches for every gem", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "junction");
  const board = page.getByTestId("junction-board");
  await expect(page.getByTestId("junction-gem").first()).toBeVisible({ timeout: 8000 });
  await bot(
    page,
    `() => { const p = ${press}; const now = performance.now(); window.__jn = window.__jn || { a: 0, b: 0 };
      const b = document.querySelector('[data-testid=junction-board]'); if (!b) return;
      for (const k of ['a', 'b']) {
        const need = b.dataset['need' + k.toUpperCase()]; const has = b.getAttribute('data-switch-' + k);
        if (need && need !== has && now - window.__jn[k] > 90) { window.__jn[k] = now; p(document.querySelector('[data-testid=junction-pad-' + k + ']')); }
      } }`,
  );
  await page.waitForTimeout(9000);
  await shot(page, "junction", isMobile);
  const score = await finalScore(page, 80_000);
  // 40 gems at 100 with a combo up to ×1.5: a clean run is close to 5,800.
  expect(score).toBeGreaterThan(5000);
  await expect(board).toHaveCount(0);
});

test("Junction: F and J flip the switches", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard");
  test.setTimeout(90_000);
  await start(page, "junction");
  const board = page.getByTestId("junction-board");
  await expect(board).toHaveAttribute("data-switch-a", "L");
  await page.keyboard.press("f");
  await expect(board).toHaveAttribute("data-switch-a", "R");
  await page.keyboard.press("j");
  await expect(board).toHaveAttribute("data-switch-b", "R");
});

test("Parry: block every real blade on the beat, ignore the feints", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "parry");
  await expect(page.getByTestId("parry-blade").first()).toBeAttached({ timeout: 8000 });
  await bot(
    page,
    `() => { const p = ${press}; const now = performance.now(); window.__pr = window.__pr || {};
      document.querySelectorAll('[data-testid=parry-blade]').forEach((b) => {
        if (b.getAttribute('data-feint') === '1') return;
        const at = Number(b.getAttribute('data-impact-at')); if (window.__pr[at]) return;
        if (now >= at - 12) { window.__pr[at] = 1; p(document.querySelector('[data-testid=parry-' + b.getAttribute('data-dir') + ']')); }
      }); }`,
  );
  await page.waitForTimeout(8000);
  await shot(page, "parry", isMobile);
  const score = await finalScore(page, 80_000);
  // 36 blades, mostly Perfect with the combo: a clean run is well above 4,000.
  expect(score).toBeGreaterThan(3500);
});

test("Parry: a press with nothing there, then a blade that gets through", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard");
  test.setTimeout(90_000);
  await start(page, "parry");
  const arena = page.getByTestId("parry-arena");
  await page.keyboard.press("ArrowUp");
  await expect(arena).toHaveAttribute("data-last", "whiff");
  await expect(arena).toHaveAttribute("data-last", "late", { timeout: 10_000 });
});

test("Tether: stay locked on the orb for the whole run", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "tether");
  const arena = page.getByTestId("tether-arena");
  await expect(arena).toHaveAttribute("data-orb-x", /\d/, { timeout: 8000 });
  if (isMobile) {
    // A finger drags the reticle: put it down anywhere, then move by the gap to the orb.
    await bot(
      page,
      `() => { const a = document.querySelector('[data-testid=tether-arena]'); if (!a || a.dataset.over) return;
        const r = a.getBoundingClientRect(); const s = window.__tt = window.__tt || { x: r.left + 20, y: r.bottom - 20, down: false };
        const ev = (type) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: s.x, clientY: s.y });
        if (!s.down) { s.down = true; a.dispatchEvent(ev('pointerdown')); return; }
        const dx = (Number(a.dataset.orbX) - Number(a.dataset.cursorX)) / 100 * r.width;
        const dy = (Number(a.dataset.orbY) - Number(a.dataset.cursorY)) / 100 * r.height;
        s.x += dx; s.y += dy; a.dispatchEvent(ev('pointermove')); }`,
    );
  } else {
    await bot(
      page,
      `() => { const a = document.querySelector('[data-testid=tether-arena]'); if (!a || a.dataset.over) return;
        const r = a.getBoundingClientRect();
        a.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: r.left + Number(a.dataset.orbX) / 100 * r.width, clientY: r.top + Number(a.dataset.orbY) / 100 * r.height })); }`,
    );
  }
  await page.waitForTimeout(12_000);
  await shot(page, "tether", isMobile);
  await expect(arena).toHaveAttribute("data-on", "1");
  const score = await finalScore(page, 60_000);
  // Locked on from start to end (one frame behind on darts): close to the ~2,600 maximum.
  expect(score).toBeGreaterThan(2000);
});

test("Tether: the arrow keys steer the reticle, leaving the orb drops the lock", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard");
  test.setTimeout(90_000);
  await start(page, "tether");
  const arena = page.getByTestId("tether-arena");
  await expect(arena).toHaveAttribute("data-cursor-x", /\d/, { timeout: 8000 });
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(600);
  await page.keyboard.up("ArrowRight");
  expect(Number(await arena.getAttribute("data-cursor-x"))).toBeGreaterThan(80);
  await expect(arena).toHaveAttribute("data-on", "0");
});
