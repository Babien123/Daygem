import { expect, type Locator, type Page, test } from "@playwright/test";

/*
 * The five newer strategy duels (Snare, Span, Spill, Leapfrog, Mill): each is played
 * to the end against the computer with a simple policy, then "See results" must
 * reach the results screen.
 */
const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const tips = page.getByTestId("first-time-tips");
  await expect(tips).toBeVisible();
  await tips.getByRole("button", { name: "Skip" }).click();
  await expect(tips).toBeHidden();
}

/** Waits for the player's turn, then runs `move`, until the game is over. */
async function playOut(page: Page, id: string, board: Locator, isMobile: boolean, move: (n: number) => Promise<void>, max = 120) {
  for (let n = 0; n < max; n++) {
    await expect(board).not.toHaveAttribute("data-turn", "ai", { timeout: 20_000 });
    if ((await board.getAttribute("data-turn")) === "over") break;
    await move(n);
    if (n === 2) await shot(page, `${id}-mid`, isMobile);
  }
  await expect(board).toHaveAttribute("data-turn", "over", { timeout: 20_000 });
  await shot(page, `${id}-over`, isMobile);
  await page.getByRole("button", { name: /See results/ }).click();
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
}

test.describe("more strategy duels", () => {
  test.describe.configure({ timeout: 240_000 });

  test("Snare: place stones until the first capture", async ({ page, isMobile }) => {
    await start(page, "snare");
    const board = page.getByTestId("snare");
    await playOut(page, "snare", board, isMobile, async () => {
      const snare = board.locator("[data-snare]");
      await ((await snare.count()) ? snare.first() : board.locator("[data-legal]").nth(10)).click();
    });
  });

  test("Span: claim hexes until a road links its edges", async ({ page, isMobile }) => {
    await start(page, "span");
    const board = page.getByTestId("span");
    await playOut(page, "span", board, isMobile, async (n) => {
      // Straight down the middle column first, then whatever is free.
      const mid = board.locator(`[data-legal][data-cell="${n * 7 + 3}"]`);
      await ((await mid.count()) ? mid : board.locator("[data-legal]").first()).click();
    });
  });

  test("Spill: pick the colour that gains most until someone has half", async ({ page, isMobile }) => {
    await start(page, "spill");
    const board = page.getByTestId("spill");
    const palette = page.getByTestId("spill-palette");
    await playOut(page, "spill", board, isMobile, async () => {
      const gains = await palette.locator("button:enabled").evaluateAll((els) => els.map((e) => [Number(e.getAttribute("data-colour")), Number(e.getAttribute("data-gain"))]));
      const [k] = gains.sort((a, b) => b[1]! - a[1]!)[0]!;
      await palette.locator(`[data-colour="${k}"]`).click();
    });
  });

  test("Leapfrog: hop until someone is stuck", async ({ page, isMobile }) => {
    await start(page, "leapfrog");
    const board = page.getByTestId("leapfrog");
    await playOut(page, "leapfrog", board, isMobile, async () => {
      await board.locator("button[data-movable]").first().click();
      await board.locator("button[data-landing]").first().click();
    });
  });

  test("Mill: place, slide and take until the game ends", async ({ page, isMobile }) => {
    await start(page, "mill");
    const board = page.getByTestId("mill");
    await playOut(page, "mill", board, isMobile, async () => {
      for (let step = 0; step < 3; step++) {
        const phase = await board.getAttribute("data-phase");
        if (phase === "take") await board.locator("button[data-take]").first().click();
        else if (phase === "place") await board.locator("button[data-target]").first().click();
        else {
          await board.locator("button[data-movable]").first().click();
          await board.locator("button[data-target]").first().click();
        }
        if ((await board.getAttribute("data-phase")) !== "take") break;
      }
    }, 160);
  });
});
