import { expect, test } from "@playwright/test";

/*
 * The next place on the leaderboard while you play (GoalLine). Like server-sync.spec.ts it needs a build with a
 * database, and skips otherwise. The board itself is made up here, so that the places are known.
 */
test("a place you take shows in the bar, moves nothing in the game, and stays quiet about places far away", async ({ page, request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok() || !(await health.json()).server, "built without a database");

  await page.route("**/api/leaderboard?*", async (route) => {
    const top = [{ rank: 1, name: "Ada", score: 9_000_000 }, { rank: 2, name: "Bo", score: 8_000_000 }, { rank: 3, name: "Cy", score: 60 }];
    await route.fulfill({ json: { board: "game", puzzle: 1, gameId: "pop", games: [], players: 3, average: null, top, around: [], near: [], me: null, range: "all", variant: "" } });
  });
  await page.addInitScript(() => localStorage.setItem("daygem:tips:pop", "1"));
  await page.goto("/play/pop?mode=practice");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  const floor = page.locator("[data-floor]");
  await page.getByTestId("pop-target").waitFor();
  const before = await floor.boundingBox();

  const taken = page.getByTestId("goal-taken");
  await expect(async () => {
    await page.getByTestId("pop-target").dispatchEvent("pointerdown", {}, { timeout: 1000 });
    await expect(taken).toHaveText("3rd place!", { timeout: 300 });
  }).toPass({ timeout: 20_000 });
  expect(await floor.boundingBox()).toEqual(before);
  await expect(taken).toHaveCount(0, { timeout: 6000 });
  await expect(page.getByTestId("goal-line")).toHaveCount(0);
});
