import { expect, test } from "@playwright/test";

/** New games: trying the last one is a small moment. */

test("trying the last new game pops a toast", async ({ page }) => {
  const res = await page.request.get("/explore?category=new");
  const ids = [...new Set([...(await res.text()).matchAll(/\/play\/([a-z0-9]+)\?mode=practice/g)].map((m) => m[1]!))];
  expect(ids.length).toBeGreaterThan(1);
  const store = (list: string[]) =>
    page.evaluate((l) => {
      const now = new Date().toISOString();
      localStorage.setItem("ff:v1:results", JSON.stringify(l.map((gameId) => ({ gameId, mode: "practice", seed: "x", score: 500, rounds: [], durationMs: 30000, finishedAt: now }))));
      window.dispatchEvent(new StorageEvent("storage", { key: "ff:v1:results" }));
    }, list);

  await page.goto("/explore");
  await store(ids.slice(1));
  await page.reload();
  // The page must have read the stored results first (cards show them once it has), or there is no "before" to compare with.
  await expect(page.getByTestId(`best-${ids[1]}`).first()).toContainText("500");
  await expect(page.getByTestId("new-done-toast")).toHaveCount(0);
  await store(ids);
  await expect(page.getByTestId("new-done-toast")).toContainText("Every new game tried");

});
