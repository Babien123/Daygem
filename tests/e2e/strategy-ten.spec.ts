import { expect, type Locator, type Page, test } from "@playwright/test";

/*
 * The eight new strategy duels: each one is played to the end against the computer
 * with a simple policy, then "See results" must reach the results screen.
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
const ids = (loc: Locator, attr = "data-cell") => loc.evaluateAll((els, a) => els.map((e) => Number(e.getAttribute(a))), attr);

/** Waits for the player's turn, then runs `move`, until the game is over. */
async function playOut(page: Page, id: string, board: Locator, isMobile: boolean, move: (n: number) => Promise<void>, max = 90) {
  for (let n = 0; n < max; n++) {
    await expect(board).not.toHaveAttribute("data-turn", /^(ai|busy)$/, { timeout: 20_000 });
    if ((await board.getAttribute("data-turn")) === "over") break;
    await move(n);
    if (n === 4) await shot(page, `${id}-mid`, isMobile);
  }
  await expect(board).toHaveAttribute("data-turn", "over", { timeout: 20_000 });
  await shot(page, `${id}-over`, isMobile);
  await page.getByRole("button", { name: /See results/ }).click();
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
}

test.describe("strategy duels", () => {
  test.describe.configure({ timeout: 240_000 });

  test("Four Up: drop discs until someone connects or the board fills", async ({ page, isMobile }) => {
    await start(page, "fourup");
    const board = page.getByTestId("fourup-board");
    await playOut(page, "fourup", board, isMobile, async () => {
      const cols = await ids(board.locator("[data-legal]"), "data-col");
      const pick = [...cols].sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3))[0]!;
      await board.locator(`[data-legal][data-col="${pick}"]`).first().click();
    });
  });

  test("Sow: sow seeds until a row runs dry", async ({ page, isMobile }) => {
    await start(page, "sow");
    const board = page.getByTestId("sow-board");
    await playOut(page, "sow", board, isMobile, async () => {
      await board.locator("[data-legal]").last().click();
    }, 120);
  });

  test("Nested: play into the board the computer sends you to", async ({ page, isMobile }) => {
    await start(page, "nested");
    const board = page.getByTestId("nested-board");
    await playOut(page, "nested", board, isMobile, async (n) => {
      const legal = board.locator("[data-legal]");
      const c = await legal.count();
      await legal.nth((n * 7) % c).click();
    });
  });

  test("Breach: march pawns forward, taking when possible", async ({ page, isMobile }) => {
    await start(page, "breach");
    const board = page.getByTestId("breach-board");
    await playOut(page, "breach", board, isMobile, async (n) => {
      const movable = board.locator("[data-movable]");
      await movable.nth(n % (await movable.count())).click();
      const capture = board.locator("[data-target='capture']");
      await (await capture.count() ? capture.first() : board.locator("[data-target]").first()).click();
    });
  });

  test("Crumble: hop until someone is stuck", async ({ page, isMobile }) => {
    await start(page, "crumble");
    const board = page.getByTestId("crumble-board");
    await expect(page.getByTestId("crumble-you")).toBeVisible();
    await playOut(page, "crumble", board, isMobile, async (n) => {
      const t = board.locator("[data-target]");
      await t.nth(n % (await t.count())).click();
    });
  });

  test("Salvo: fire row by row until a fleet is sunk", async ({ page, isMobile }) => {
    await start(page, "salvo");
    const board = page.getByTestId("salvo-board");
    await playOut(page, "salvo", board, isMobile, async () => {
      await board.locator("button[data-cell]:not([data-state]):enabled").first().click();
    }, 70);
  });

  test("Detour: walk to the far row, placing one wall on the way", async ({ page, isMobile }) => {
    await start(page, "detour");
    const board = page.getByTestId("detour-board");
    // Head for the far row, but avoid going back and forth around a wall.
    const visits = new Map<number, number>();
    await playOut(page, "detour", board, isMobile, async (n) => {
      if (n === 1) {
        await page.getByTestId("detour-wall-mode").click();
        await expect(board).toHaveAttribute("data-mode", "wall");
        const joints = board.locator("[data-joint]");
        for (let k = 0; k < (await joints.count()); k++) {
          await joints.nth((k * 5 + 3) % (await joints.count())).click({ force: true });
          if ((await board.getAttribute("data-turn")) !== "you") return;
          // Two-tap on touch: a second tap confirms.
          await joints.nth((k * 5 + 3) % (await joints.count())).click({ force: true }).catch(() => {});
          if ((await board.getAttribute("data-turn")) !== "you") return;
        }
        await page.getByTestId("detour-wall-mode").click();
      }
      if ((await board.getAttribute("data-turn")) !== "you") return;
      const t = await ids(board.locator("[data-target]"));
      const cost = (c: number) => Math.floor(c / 7) + 3 * (visits.get(c) ?? 0);
      const best = t.sort((a, b) => cost(a) - cost(b))[0]!;
      visits.set(best, (visits.get(best) ?? 0) + 1);
      await board.locator(`[data-target][data-cell="${best}"]`).click();
    }, 80);
  });

  test("Twist: place a marble, then twist a quarter", async ({ page, isMobile }) => {
    await start(page, "twist");
    const board = page.getByTestId("twist-board");
    await playOut(page, "twist", board, isMobile, async (n) => {
      const open = board.locator("[data-open]");
      await open.nth((n * 5) % (await open.count())).click();
      await expect(board).toHaveAttribute("data-turn", /twist|over|ai|busy/);
      if ((await board.getAttribute("data-turn")) !== "twist") return;
      await page.getByTestId(`twist-${n % 4}-${n % 2 ? "cw" : "ccw"}`).click();
    }, 40);
  });
});
