import { expect, type Page, test } from "@playwright/test";

/** The five knowledge games added together: each is played through to its results in free play. */

async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}
async function results(page: Page) {
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 15_000 });
}
const score = async (page: Page) => Number((await page.getByTestId("final-score").textContent())!.replace(/\D/g, ""));

test("Currency: twelve notes, one deliberate miss", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "currency");
  const card = page.getByTestId("currency-card");
  for (let i = 0; i < 12; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`), { timeout: 10_000 });
    const answer = (await card.getAttribute("data-answer"))!;
    const idle = page.locator('button[data-state="idle"]');
    await expect(idle).toHaveCount(4);
    const texts = (await idle.allTextContents()).map((t) => t.replace(/^\d/, "").trim());
    const pick = i === 2 ? texts.find((t) => t !== answer)! : answer;
    await idle.nth(texts.indexOf(pick)).click();
    await expect(card).toHaveAttribute("data-correct", i === 2 ? "false" : "true");
  }
  await results(page);
  await expect.poll(() => score(page), { timeout: 8000 }).toBeGreaterThan(11 * 100);
});

test("Fact or Fiction: a minute of right calls, one wrong", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "factorfiction");
  const game = page.getByTestId("factorfiction");
  let answered = 0;
  for (let i = 0; i < 300 && (await game.getAttribute("data-phase")) !== "over"; i++) {
    if ((await game.getAttribute("data-phase")) !== "ask") {
      await page.waitForTimeout(80);
      continue;
    }
    const truth = (await game.getAttribute("data-truth")) === "true";
    const say = answered === 3 ? !truth : truth;
    await page.getByRole("button", { name: say ? "Fact" : "Fiction", exact: true }).click({ timeout: 2000 }).catch(() => {});
    answered++;
    await page.waitForTimeout(300);
  }
  await results(page);
  expect(answered).toBeGreaterThan(10);
  await expect.poll(() => score(page), { timeout: 8000 }).toBeGreaterThan(1000);
});

test("Bookshelf: six shelves of five works", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "bookshelf");
  const game = page.getByTestId("bookshelf");
  for (let i = 0; i < 30; i++) {
    await expect(game).toHaveAttribute("data-phase", "ask", { timeout: 8000 });
    const side = (await game.getAttribute("data-side")) as "left" | "right";
    const pick = i === 7 ? (side === "left" ? "right" : "left") : side;
    await game.locator(`button[data-side="${pick}"]`).click();
  }
  await results(page);
  // 29 right works, five full shelves.
  await expect.poll(() => score(page), { timeout: 8000 }).toBeGreaterThan(29 * 100 + 5 * 100);
});

test("Landmarks: ten postcards with the city bonus", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "landmarks");
  const card = page.getByTestId("landmarks-card");
  let cities = 0;
  for (let i = 0; i < 10; i++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${i + 1} /`), { timeout: 10_000 });
    const country = (await card.getAttribute("data-answer"))!;
    await page.locator('button[data-state="idle"]').filter({ hasText: new RegExp(`^\\d?${country.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) }).click();
    const city = await card.getAttribute("data-city");
    if (city) {
      cities++;
      await page.locator('button[data-kind="city"]').filter({ hasText: city }).click();
    }
    await expect(card).toHaveAttribute("data-correct", "true");
  }
  expect(cities).toBeGreaterThanOrEqual(3);
  await results(page);
  await expect.poll(() => score(page), { timeout: 8000 }).toBeGreaterThan(10 * 100 + cities * 100);
});

test("Patent: ten inventions, dead on", async ({ page }) => {
  test.setTimeout(150_000);
  await start(page, "patent");
  const game = page.getByTestId("patent");
  for (let i = 0; i < 10; i++) {
    await expect(game).toHaveAttribute("data-phase", "guess", { timeout: 10_000 });
    const year = Number(await game.getAttribute("data-year"));
    // Keyboard: arrows nudge a year, Shift+arrows ten. Start from the default and walk there.
    for (let k = 0; k < 80; k++) {
      const cur = Number(await page.getByTestId("patent-guess").textContent());
      if (cur === year && k > 0) break;
      const diff = year - cur;
      await page.keyboard.press(`${Math.abs(diff) >= 10 ? "Shift+" : ""}${diff >= 0 ? "ArrowRight" : "ArrowLeft"}`);
    }
    await expect(page.getByTestId("patent-guess")).toHaveText(String(year));
    await page.getByRole("button", { name: /^Lock in/ }).click();
    await expect(game).toHaveAttribute("data-phase", "reveal");
    await page.getByRole("button", { name: /Next invention|See results/ }).click();
  }
  await results(page);
  await expect.poll(() => score(page), { timeout: 8000 }).toBeGreaterThan(10 * 400);
});
