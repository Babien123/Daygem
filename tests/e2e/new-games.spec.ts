import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}

async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}

test("Warmer: guesses get distance and direction, then give up", async ({ page, isMobile }) => {
  await start(page, "warmer");
  const input = page.getByRole("textbox", { name: "Country" });
  const found = page.getByText(/ in \d+ guess/);
  for (const c of ["Brazil", "Japan", "Kenya"]) {
    await input.fill(c);
    await input.press("Enter");
    if (await found.isVisible()) {
      // Practice seeds are random: we may have hit the hidden country by luck.
      await page.getByRole("button", { name: /See results/ }).click();
      await expect(page.getByTestId("final-score")).toBeVisible();
      return;
    }
  }
  await expect(page.getByRole("list", { name: /Your guesses/ }).getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText(/km/).first()).toBeVisible();
  await shot(page, "warmer", isMobile);
  // Autocomplete offers matches.
  await input.fill("Swed");
  await expect(page.getByRole("option").first()).toBeVisible();
  await input.fill("");
  await page.getByRole("button", { name: "Give up" }).click();
  await expect(page.getByText(/The answer was/)).toBeVisible();
  await page.getByRole("button", { name: /See results/ }).click();
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("True Scale: resize, lock in, reveal, five rounds", async ({ page, isMobile }) => {
  await start(page, "truescale");
  for (let r = 1; r <= 5; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const slider = page.getByRole("slider", { name: /Size of/ });
    await slider.focus();
    await slider.press("ArrowRight");
    await slider.press("ArrowRight");
    if (r === 1) await shot(page, "truescale", isMobile);
    await page.getByRole("button", { name: "Lock in" }).click();
    await expect(page.getByText(/too small|too big|Spot on|Perfect/i).first()).toBeVisible();
    if (r === 1) await shot(page, "truescale-reveal", isMobile);
    await page.getByRole("button", { name: r === 5 ? /See results/ : /^Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Digits: type the number back, then miss", async ({ page, isMobile }) => {
  await start(page, "digits");
  const shown = page.getByLabel(/^Number: \d+$/);
  const label = (await shown.getAttribute("aria-label"))!;
  const number = label.replace("Number: ", "");
  if (SHOTS) await shot(page, "digits", isMobile);
  const input = page.getByRole("textbox", { name: "Your answer" });
  await input.fill(number);
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText(/next: \d+ digits/)).toBeVisible();
  await input.waitFor();
  await input.fill("1");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText(/You remembered/)).toBeVisible();
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 6000 });
});

test("Trail: tap the numbers in order, then lose both lives", async ({ page, isMobile }) => {
  await start(page, "trail");
  // Level 1: 4 numbers. Read positions while visible, then tap in order.
  const n = 4;
  const boxes = [];
  for (let i = 1; i <= n; i++) boxes.push((await page.getByRole("button", { name: `Number ${i}`, exact: true }).boundingBox())!);
  await shot(page, "trail", isMobile);
  for (const b of boxes) await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.getByText("Perfect")).toBeVisible();
  // Level 2: tap 1 then a wrong one, twice.
  for (let life = 0; life < 2; life++) {
    await expect(page.getByTestId("round")).toHaveText("5");
    await expect(page.locator('[data-phase="look"]')).toBeVisible();
    await page.getByRole("button", { name: "Number 3", exact: true }).dispatchEvent("pointerdown");
    await expect(page.getByText(/Wrong one|Out of lives/)).toBeVisible();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Pop: hit every target", async ({ page, isMobile }) => {
  await start(page, "pop");
  for (let i = 0; i < 24; i++) {
    const t = page.getByTestId("pop-target");
    await t.waitFor();
    if (i === 3) await shot(page, "pop", isMobile);
    await t.dispatchEvent("pointerdown");
  }
  await expect(page.locator("span", { hasText: /^24 \/ 24 hit$/ })).toBeVisible();
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 5000 });
});

async function drawPath(page: Page, pts: [number, number][]) {
  await page.mouse.move(pts[0]![0], pts[0]![1]);
  await page.mouse.down();
  for (const [x, y] of pts.slice(1)) await page.mouse.move(x, y);
  await page.mouse.up();
}

test("Freehand: a careful circle scores high, a lazy loop is rejected", async ({ page, isMobile }) => {
  await start(page, "freehand");
  await page.waitForTimeout(400);
  const board = page.getByTestId("freehand-board");
  const b = (await board.boundingBox())!;
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const R = b.width * 0.32;
  // An open arc is rejected and can be redrawn.
  await drawPath(page, Array.from({ length: 30 }, (_, i) => [cx + R * Math.cos(i / 10), cy + R * Math.sin(i / 10)] as [number, number]));
  await expect(page.getByText(/Close the loop|isn't a closed shape/)).toBeVisible();
  const circle = Array.from({ length: 73 }, (_, i) => [cx + R * Math.cos((i / 72) * 2 * Math.PI), cy + R * Math.sin((i / 72) * 2 * Math.PI)] as [number, number]);
  await drawPath(page, circle);
  const pct = Number.parseFloat((await page.getByTestId("freehand-percent").textContent())!);
  expect(pct).toBeGreaterThan(95);
  await shot(page, "freehand", isMobile);
  const poly = (sides: number) => {
    const out: [number, number][] = [];
    for (let k = 0; k <= sides; k++) {
      const a0 = -Math.PI / 2 + (2 * Math.PI * k) / sides;
      const a1 = -Math.PI / 2 + (2 * Math.PI * (k + 1)) / sides;
      if (k === sides) break;
      for (let t = 0; t < 1; t += 0.1) out.push([cx + R * ((1 - t) * Math.cos(a0) + t * Math.cos(a1)), cy + R * ((1 - t) * Math.sin(a0) + t * Math.sin(a1))]);
    }
    out.push(out[0]!);
    return out;
  };
  for (const [sides, isLast] of [[3, false], [4, false], [0, true]] as const) {
    await page.getByRole("button", { name: /Next shape/ }).click();
    await page.waitForTimeout(300);
    await drawPath(page, sides ? poly(sides) : circle);
    expect(Number.parseFloat((await page.getByTestId("freehand-percent").textContent())!)).toBeGreaterThan(90);
    if (isLast) await page.getByRole("button", { name: /See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Hue: remember, mix, lock in, five colours", async ({ page, isMobile }) => {
  await start(page, "hue");
  for (let r = 1; r <= 5; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (r === 1) {
      await expect(page.getByTestId("hue-target")).toBeVisible();
      await shot(page, "hue-show", isMobile);
    }
    await page.getByRole("button", { name: "Lock in" }).waitFor({ timeout: 5000 });
    await page.getByRole("slider", { name: "Hue" }).fill("200");
    await page.getByRole("button", { name: "Lock in" }).click();
    await expect(page.getByText(/ΔE/)).toBeVisible();
    if (r === 1) await shot(page, "hue-reveal", isMobile);
    await page.getByRole("button", { name: r === 5 ? /See results/ : /Next colour/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});

/** Finds a path through every cell that hits the numbers in order (small boards, plain DFS). */
function solveThread(size: number, nums: Map<number, number>): number[] | null {
  const last = Math.max(...nums.values());
  const start = [...nums.entries()].find(([, n]) => n === 1)![0];
  const total = size * size;
  const seen = new Set<number>([start]);
  const path = [start];
  const nb = (c: number) => {
    const r = Math.floor(c / size);
    const k = c % size;
    return [r > 0 ? c - size : -1, r < size - 1 ? c + size : -1, k > 0 ? c - 1 : -1, k < size - 1 ? c + 1 : -1].filter((x) => x >= 0);
  };
  const go = (next: number): boolean => {
    if (path.length === total) return true;
    for (const c of nb(path[path.length - 1]!)) {
      if (seen.has(c)) continue;
      const n = nums.get(c);
      if (n !== undefined && n !== next) continue;
      if (n === last && path.length + 1 !== total) continue;
      seen.add(c);
      path.push(c);
      if (go(n !== undefined ? next + 1 : next)) return true;
      path.pop();
      seen.delete(c);
    }
    return false;
  };
  return go(2) ? path : null;
}

test("Thread: solve the first board by dragging", async ({ page, isMobile }) => {
  await start(page, "thread");
  await page.waitForTimeout(500);
  const board = page.getByTestId("thread-board");
  const size = Number(await board.getAttribute("data-size"));
  const nums = new Map<number, number>();
  for (const el of await page.locator("[data-testid^=thread-num-]").all()) {
    nums.set(Number(await el.getAttribute("data-cell")), Number((await el.getAttribute("data-testid"))!.replace("thread-num-", "")));
  }
  const sol = solveThread(size, nums)!;
  expect(sol).not.toBeNull();
  const b = (await board.boundingBox())!;
  const at = (c: number): [number, number] => [b.x + ((c % size) + 0.5) * (b.width / size), b.y + (Math.floor(c / size) + 0.5) * (b.height / size)];
  // Half the path, back up two cells, then finish.
  const half = sol.slice(0, 12);
  await drawPath(page, half.map(at));
  await shot(page, "thread", isMobile);
  await drawPath(page, [at(half[half.length - 1]!), at(half[half.length - 2]!), at(half[half.length - 3]!)]);
  await expect(page.getByText(/^10\/25 cells/)).toBeVisible();
  await drawPath(page, sol.slice(9).map(at));
  await expect(page.getByRole("button", { name: /Next puzzle/ })).toBeVisible();
  await shot(page, "thread-solved", isMobile);
});

test("More or Less: answer until wrong", async ({ page, isMobile }) => {
  await start(page, "moreorless");
  await shot(page, "moreorless", isMobile);
  // Keep answering "More"; it is wrong eventually.
  for (let i = 0; i < 40; i++) {
    const over = page.getByText(/streak ends at|Time's up/);
    if (await over.isVisible()) break;
    const btn = page.getByRole("button", { name: /More/ });
    await btn.waitFor({ timeout: 4000 }).catch(() => {});
    if (await over.isVisible()) break;
    await btn.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(120);
    if (i === 0) await shot(page, "moreorless-reveal", isMobile);
  }
  await expect(page.getByText(/streak ends at/)).toBeVisible();
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 6000 });
});
