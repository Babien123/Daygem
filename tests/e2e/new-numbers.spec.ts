import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page, timeout = 10_000) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout });
}
const finalScore = async (page: Page) => Number(await page.getByTestId("final-score").getAttribute("data-score"));
const over = (page: Page) => page.getByTestId("final-score").isVisible();

test("Factor: crack numbers into primes until time runs out, one wrong tap", async ({ page, isMobile }) => {
  test.setTimeout(150_000);
  await start(page, "factor");
  const stage = page.getByTestId("factor-stage");
  await expect(stage).toBeVisible();
  let taps = 0;
  let wrongDone = false;
  while (!(await over(page))) {
    const left = await stage.getAttribute("data-left", { timeout: 2000 }).catch(() => null);
    // With a time limit here too: the time may run out right between the two, and the stage never comes back.
    if (!left || (await stage.getAttribute("data-solved", { timeout: 2000 }).catch(() => "x"))) {
      await page.waitForTimeout(100);
      continue;
    }
    const n = Number(left);
    let p = [2, 3, 5, 7, 11, 13].find((q) => n % q === 0)!;
    if (!wrongDone && taps === 3) {
      p = [2, 3, 5, 7, 11, 13].find((q) => n % q !== 0)!;
      wrongDone = true;
    }
    await page.getByRole("button", { name: `Prime ${p}`, exact: true }).dispatchEvent("pointerdown", undefined, { timeout: 2000 }).catch(() => {});
    taps++;
    if (taps === 4) await shot(page, "factor-wrong", isMobile);
    await page.waitForTimeout(220);
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(1500);
});

const SIGN: Record<string, string> = { "+": "Plus", "−": "Minus", "×": "Times", "÷": "Divide" };

test("Signs: fill in the signs, one wrong try and one skip", async ({ page, isMobile }) => {
  test.setTimeout(150_000);
  await start(page, "signs");
  const stage = page.getByTestId("signs-stage");
  await expect(stage).toBeVisible();
  let n = 0;
  while (!(await over(page))) {
    const phase = await stage.getAttribute("data-phase", { timeout: 2000 }).catch(() => null);
    if (phase !== "play") {
      await page.waitForTimeout(100);
      continue;
    }
    const ops = [...(await stage.getAttribute("data-answer"))!];
    n++;
    if (n === 2) {
      // A wrong set of signs first: it shows what it makes and clears the gaps.
      for (const o of ops) await page.getByRole("button", { name: SIGN[o === "+" ? "×" : "+"]!, exact: true }).dispatchEvent("pointerdown");
      await expect(stage).toHaveAttribute("data-phase", "wrong");
      await expect(page.getByText(/^That makes/)).toBeVisible();
      await shot(page, "signs-wrong", isMobile);
      continue;
    }
    if (n === 4) {
      await page.getByRole("button", { name: "Skip" }).click();
      await expect(stage).toHaveAttribute("data-phase", "skipped");
      continue;
    }
    for (const o of ops) await page.getByRole("button", { name: SIGN[o]!, exact: true }).dispatchEvent("pointerdown", undefined, { timeout: 2000 }).catch(() => {});
    if (n === 1) await shot(page, "signs-right", isMobile);
    await page.waitForTimeout(150);
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(1000);
});

test("Solve: find x for a minute, one wrong answer", async ({ page, isMobile }) => {
  test.setTimeout(150_000);
  await start(page, "solve");
  const stage = page.getByTestId("solve-stage");
  await expect(stage).toBeVisible();
  let n = 0;
  while (!(await over(page))) {
    const phase = await stage.getAttribute("data-phase", { timeout: 2000 }).catch(() => null);
    if (phase !== "ask") {
      await page.waitForTimeout(100);
      continue;
    }
    n++;
    const x = Number(await stage.getAttribute("data-x"));
    const typed = String(n === 2 ? x + 1 : x);
    for (const ch of typed) await page.getByRole("button", { name: ch === "-" ? "Minus" : ch, exact: true }).dispatchEvent("pointerdown");
    await page.getByRole("button", { name: "Submit" }).dispatchEvent("pointerdown", undefined, { timeout: 2000 }).catch(() => {});
    if (n === 2) {
      await expect(stage).toHaveAttribute("data-phase", "wrong");
      await shot(page, "solve-wrong", isMobile);
    }
    await page.waitForTimeout(150);
  }
  expect(n).toBeGreaterThan(10);
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(1500);
});

test("Bargain: twelve price tags, one wrong", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "bargain");
  const q = page.getByTestId("bargain-question");
  const options = page.getByTestId("bargain-options").getByRole("button");
  for (let i = 0; i < 12; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    const answer = Number(await q.getAttribute("data-answer"));
    const count = await options.count();
    await options.nth(i === 1 ? (answer + 1) % count : answer).dispatchEvent("pointerdown");
    await expect(q).toHaveAttribute("data-result", i === 1 ? "wrong" : "right");
    if (i < 2) await shot(page, `bargain-${i}`, isMobile);
    // Tapping again moves on straight away.
    await options.first().dispatchEvent("pointerdown");
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(1500);
});

test("Magic: fill five squares, one swap", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await start(page, "magic");
  const board = page.getByTestId("magic-board");
  for (let i = 0; i < 5; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`));
    const empty = (await board.getAttribute("data-empty"))!.split(",").map(Number);
    const solution = (await board.getAttribute("data-solution"))!.split(",").map(Number);
    const place = empty.map((pos, k) => [pos, solution[k]!] as const);
    if (i === 0) {
      // Put the first two tiles the wrong way round, then swap them.
      const [[p0, v0], [p1, v1]] = place as [readonly [number, number], readonly [number, number]];
      await page.getByRole("button", { name: `Tile ${v1}`, exact: true }).click();
      await page.locator(`button[data-pos="${p0}"]`).click();
      await page.getByRole("button", { name: `Tile ${v0}`, exact: true }).click();
      await page.locator(`button[data-pos="${p1}"]`).click();
      for (const [pos, v] of place.slice(2)) {
        await page.getByRole("button", { name: `Tile ${v}`, exact: true }).click();
        await page.locator(`button[data-pos="${pos}"]`).click();
      }
      await expect(board).not.toHaveAttribute("data-result", "solved");
      await shot(page, "magic-wrong", isMobile);
      await page.locator(`button[data-pos="${p0}"]`).click();
      await page.locator(`button[data-pos="${p1}"]`).click();
    } else {
      for (const [pos, v] of place) {
        await page.getByRole("button", { name: `Tile ${v}`, exact: true }).click();
        await page.locator(`button[data-pos="${pos}"]`).click();
      }
    }
    await expect(board).toHaveAttribute("data-result", "solved");
    if (i === 0) await shot(page, "magic-solved", isMobile);
    await page.getByRole("button", { name: /Next square|See results/ }).click();
  }
  await results(page);
  await expect.poll(() => finalScore(page), { timeout: 6000 }).toBeGreaterThan(2000);
});
