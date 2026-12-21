import { expect, test } from "@playwright/test";
import { goToASimpleDailyDay, playSimpleDaily } from "./simple-daily";

/** "Challenge a friend": from a friend's chip (or marker) on the results, a link that races your run. */

test("challenge a friend from the results, and the link plays as their daily, then as a duel", async ({ page, browser }) => {
  const { day, game } = await goToASimpleDailyDay(page);
  const puzzle = Number((await page.getByText(/No\. \d+/).first().textContent())!.match(/No\. (\d+)/)![1]);
  await page.evaluate(
    ([puzzle, game]) => localStorage.setItem("ff:v1:player", JSON.stringify({ id: "me-e2e", name: "", friends: [{ id: "f-mira", name: "Mira", at: new Date().toISOString(), days: { [puzzle as number]: { [game as string]: 1_000_000 } } }], leagues: [], seen: [] })),
    [puzzle, game] as const,
  );
  await playSimpleDaily(page, game);

  // Tap Mira's chip: the face-off, then a name before anything can be sent.
  await page.getByTestId("friend-chip").click();
  const sheet = page.getByTestId("challenge-sheet");
  await expect(sheet.getByRole("dialog", { name: "Challenge Mira" })).toBeVisible();
  await expect(page.getByTestId("challenge-copy")).toBeDisabled();
  await page.getByTestId("challenge-name").fill("Sam");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("challenge-copy")).toBeEnabled();
  const text = (await page.getByTestId("challenge-text").textContent())!;
  expect(text).toContain("Mira, you beat me on");
  const link = text.match(/https?:\/\/\S+/)![0];
  expect(link).toContain(`/play/${game}?c=C1`);
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);

  // A friend who hasn't played today: it's their daily (counts), with Sam's run alongside.
  const ctx = await browser.newContext();
  const friend = await ctx.newPage();
  await friend.clock.setFixedTime(day);
  await friend.goto(new URL(link).pathname + new URL(link).search);
  const intro = friend.getByTestId("challenge-intro");
  await expect(intro).toHaveAttribute("data-play", "daily");
  await expect(intro).toContainText(`Sam challenged you`);
  await expect(friend.getByRole("button", { name: "Play daily challenge" })).toBeVisible();
  await ctx.close();

  // Sam already played this puzzle, so the same link is a duel for Sam: never counts.
  await page.goto(new URL(link).pathname + new URL(link).search);
  await expect(page.getByTestId("challenge-intro")).toHaveAttribute("data-play", "ghost");
  await expect(page.getByRole("button", { name: "Start the duel" })).toBeVisible();
});

test("a challenge daily shows who won and offers a challenge back", async ({ page }) => {
  const { game } = await goToASimpleDailyDay(page);
  const puzzle = Number((await page.getByText(/No\. \d+/).first().textContent())!.match(/No\. (\d+)/)![1]);
  // Built the way the site builds it, so the test doesn't depend on the encoding.
  const code = await page.evaluate(([g, p]) => "C1" + btoa(JSON.stringify({ g, p, n: "Mira", s: 3 })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), [game, puzzle] as const);
  await page.goto(`/play/${game}?c=${code}`);
  await expect(page.getByTestId("challenge-intro")).toHaveAttribute("data-play", "daily");
  await page.getByRole("button", { name: "Play daily challenge" }).click();
  const rounds = game === "landmass" ? 7 : 8;
  await expect(page.getByTestId("ghost-bar")).toBeVisible();
  for (let r = 1; r <= rounds; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    if (game === "landmass") await page.locator('button[data-tone="b"]').click();
    else await page.locator('button[data-state="idle"]').first().click();
    await page.getByRole("button", { name: r === rounds ? /See results/ : /Next/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 10_000 });
  // Still a normal counted daily, plus the challenge line.
  await expect(page.getByText(/Daily No\. \d+/)).toBeVisible();
  await expect(page.getByTestId("challenge-result")).toContainText("Mira");
  await expect(page.getByTestId("challenge-button")).toHaveText(/Challenge Mira back/);
});
