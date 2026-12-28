import { expect, test } from "@playwright/test";

test("the Daily Set is a geography game, a memory game and one rotating game", async ({ page }) => {
  await page.goto("/daily");
  // No end anchor: on phones the "Toughest today" badge is part of the hardest game's heading, and which game that is changes with the day.
  await expect(page.getByRole("heading", { name: /^(Shape Rush|Landmass|Warmer|True Scale|Outline)/ }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /^(Echo|Hue|Afterimage)/ }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /^(Flinch|Pop|Bisect|Freehand|Sleight|Thread|More or Less|Ballpark|Next in Line|Fold|Dead On|Tint|Clash|Rank It|Sum Up|Turn|Stack|Quartets|Crowns|Quickfire|Tempo|Pitch|Refrain|Drift|Ricochet|Seek|Jumble|Swarm|Capitals|Reckon|Turncoat|Fences|Sweet Spot|Snap|Mood|Clapback|Orbit|Hopper|Angle|Tick|Tally|Weigh In|Odd Tile|Shift|Elements|Earlier|Linkword|Spellbound|Blackout|Blocks)/ }).first()).toBeVisible();
  for (const name of ["Headcount", "Pinpoint", "Counterweight", "Digits", "Trail"]) await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
  await expect(page.getByText("Coming soon")).toHaveCount(0);
});

async function start(page: import("@playwright/test").Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}

test("Landmass plays through seven rounds", async ({ page }) => {
  await start(page, "landmass");
  for (let r = 1; r <= 7; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await page.locator('button[data-tone="a"]').click();
    await expect(page.locator('button[data-verdict="right"], button[data-verdict="wrong"]')).toBeVisible();
    await expect(page.getByText(/You picked/)).toBeVisible();
    await page.getByRole("button", { name: r === 7 ? /See results/ : /Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Pinpoint plays through six rounds", async ({ page, isMobile }) => {
  await start(page, "pinpoint");
  const map = page.getByRole("img", { name: /World map/ });
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const box = (await map.boundingBox())!;
    await map.click({ position: { x: box.width * 0.5, y: box.height * 0.4 } });
    if (isMobile) await map.click({ position: { x: box.width * 0.5, y: box.height * 0.5 } }); // first tap zooms
    await page.getByRole("button", { name: "Lock in" }).click();
    await expect(page.getByText("Distance")).toBeVisible();
    await page.getByRole("button", { name: r === 6 ? /See results/ : /Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Bisect: draw a cut, adjust it, see the split", async ({ page }) => {
  await start(page, "bisect");
  const board = page.getByRole("img", { name: /Shape to cut/ });
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await page.waitForTimeout(400); // let the board scroll back into view
    const b = (await board.boundingBox())!;
    // Draw a vertical-ish line through the middle with the mouse.
    await page.mouse.move(b.x + b.width * 0.48, b.y + b.height * 0.05);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.5, { steps: 4 });
    await page.mouse.move(b.x + b.width * 0.52, b.y + b.height * 0.95, { steps: 4 });
    await page.mouse.up();
    // Nudge the bottom handle.
    await page.mouse.move(b.x + b.width * 0.52, b.y + b.height * 0.95);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.95, { steps: 3 });
    await page.mouse.up();
    await page.getByRole("button", { name: "Cut", exact: true }).click();
    await expect(page.getByTestId("bisect-split")).toHaveText(/\d+(\.\d)? \/ \d+/);
    await page.getByRole("button", { name: r === 6 ? /See results/ : /Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Counterweight plays through five puzzles", async ({ page }) => {
  await start(page, "counterweight");
  for (let r = 1; r <= 5; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    await page.getByRole("group", { name: "Answers" }).getByRole("button").first().click();
    await expect(page.getByText("Needed")).toBeVisible();
    await page.getByRole("button", { name: r === 5 ? /See results/ : /Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible();
});

test("Sleight shuffles, then lets you pick", async ({ page }) => {
  test.setTimeout(90_000);
  await start(page, "sleight");
  for (let r = 1; r <= 6; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const first = page.getByRole("button", { name: "Tile 1", exact: true });
    await expect(first).toBeEnabled({ timeout: 15_000 });
    await first.click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
});

test("Echo: repeat the sequence, then a wrong tap ends the run", async ({ page }) => {
  await start(page, "echo");
  const lit = page.locator('button[data-lit="true"]');
  // Level 1: one tile lights up. Remember it and tap it back.
  await expect(lit).toHaveCount(1, { timeout: 5000 });
  const label = await lit.getAttribute("aria-label");
  await expect(page.getByRole("button", { name: label! })).toBeEnabled({ timeout: 5000 });
  await page.getByRole("button", { name: label! }).dispatchEvent("pointerdown");
  await expect(page.getByTestId("round")).toHaveText(/^2/, { timeout: 5000 });
  // Level 2 starts with the same tile; answer with a different one to lose.
  await expect(page.getByRole("button", { name: label! })).toBeEnabled({ timeout: 8000 });
  const other = label === "Tile 1" ? "Tile 2" : "Tile 1";
  await page.getByRole("button", { name: other, exact: true }).dispatchEvent("pointerdown");
  await expect(page.getByText(/You reached level 2/)).toBeVisible();
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Flinch: tapping on red counts as too soon", async ({ page }) => {
  await start(page, "flinch");
  const panel = page.getByTestId("flinch-panel");
  await expect(panel).toHaveAttribute("data-phase", "red", { timeout: 5000 });
  await panel.dispatchEvent("pointerdown");
  await expect(panel).toHaveAttribute("data-kind", "early");
  await expect(page.getByText("Too soon").first()).toBeVisible();
});
