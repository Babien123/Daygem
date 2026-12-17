import { expect, test } from "@playwright/test";

/*
 * Stage 1: daily attempts reach the server. Runs only against a build with a database
 * (GET /api/health says server: true); otherwise it skips, so CI without Postgres stays green.
 */
test("a daily game creates a guest account and a counted attempt on the server", async ({ page, request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok() || !(await health.json()).server, "built without a database");

  await page.goto("/daily");
  const hrefs = await page.locator('a[href*="?mode=daily"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")!));
  const hue = hrefs.find((h) => h.startsWith("/play/hue"));
  test.skip(!hue, "Hue isn't in today's set");

  const started = page.waitForResponse((r) => r.url().endsWith("/api/attempts") && r.request().method() === "POST");
  await page.goto(hue!);
  await page.getByRole("button", { name: "Play daily challenge" }).click();
  const start = await started;
  expect(start.status()).toBe(201);
  expect((await start.json()).status).toBe("started");

  for (let r = 1; r <= 5; r++) {
    await page.getByRole("button", { name: "Lock in" }).waitFor({ timeout: 8000 });
    await page.getByRole("slider", { name: "Hue" }).fill("200");
    await page.getByRole("button", { name: "Lock in" }).click();
    const finishing = r === 5 ? page.waitForResponse((res) => /\/api\/attempts\/[^/]+\/finish$/.test(res.url())) : null;
    await page.getByRole("button", { name: r === 5 ? /See results/ : /Next colour/ }).click();
    if (finishing) expect((await finishing).status()).toBe(200);
  }
  await expect(page.getByTestId("final-score")).toBeVisible();

  // Asking to start again returns the same attempt, now counted: one attempt per game and day.
  const again = await page.request.post("/api/attempts", { data: start.request().postDataJSON() });
  expect(again.status()).toBe(200);
  expect(await again.json()).toMatchObject({ id: (await start.json()).id, status: "counted", created: false });
});
