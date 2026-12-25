import { devices, expect, test } from "@playwright/test";
import { dateKeyOf, puzzleNumberFor } from "../../src/platform/daily";
import { gamesForPuzzle } from "../../src/platform/schedule";

/** Daygem as an icon on the home screen, and the daily reminder. */

test("the site can be installed: a manifest with a name, full screen and icons that load", async ({ page, request }) => {
  await page.goto("/");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  const m = await (await request.get(href!)).json();
  expect(m).toMatchObject({ short_name: "Daygem", display: "standalone", start_url: "/" });
  for (const icon of m.icons) {
    const r = await request.get(icon.src);
    expect(r.headers()["content-type"], icon.src).toContain("image/png");
  }
  expect((await request.get("/sw.js")).headers()["content-type"]).toContain("javascript");
});

const phoneOnly = "the steps are for phones";

test("Android without the browser's own dialog: the profile shows where to find it", async ({ page, isMobile }) => {
  test.skip(!isMobile, phoneOnly);
  await page.goto("/profile");
  const row = page.getByTestId("stay-install");
  await row.getByRole("button", { name: "Show me" }).click();
  await expect(row).toContainText("Install app");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("Android with it: one tap opens it, and the row goes away after a yes", async ({ page, isMobile }) => {
  test.skip(!isMobile, phoneOnly);
  await page.goto("/profile");
  await expect(page.getByTestId("stay-install")).toBeVisible();
  await page.evaluate(() => {
    const e = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: async () => {}, userChoice: Promise.resolve({ outcome: "accepted" }) });
    window.dispatchEvent(e);
  });
  await page.getByTestId("stay-install").getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByTestId("stay-install")).toHaveCount(0);
});

test.describe("iPhone", () => {
  test.use({ userAgent: devices["iPhone 15"].userAgent });
  test("shows the Share steps", async ({ page, isMobile }) => {
    test.skip(!isMobile, phoneOnly);
    await page.goto("/profile");
    const row = page.getByTestId("stay-install");
    await row.getByRole("button", { name: "Show me" }).click();
    await expect(row).toContainText("Add to Home Screen");
  });
});

test("the card shows up once today's set is finished, and stays away when closed", async ({ page, isMobile }) => {
  test.skip(!isMobile, phoneOnly);
  await page.goto("/");
  await expect(page.getByTestId("today-hero")).toBeVisible();
  await expect(page.getByTestId("stay-card")).toHaveCount(0);
  const puzzle = puzzleNumberFor(dateKeyOf(new Date()));
  const results = gamesForPuzzle(puzzle).map((gameId) => ({ gameId, mode: "daily", seed: `daily:${puzzle}:${gameId}`, puzzle, score: 900, rounds: [{ quality: 0.8, points: 900 }], durationMs: 30_000, finishedAt: new Date().toISOString() }));
  await page.evaluate((r) => localStorage.setItem("ff:v1:results", JSON.stringify(r)), results);
  await page.reload();
  await page.getByTestId("stay-card").getByRole("button", { name: "Hide this" }).click();
  await expect(page.getByTestId("stay-card")).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("day-summary")).toBeVisible();
  await expect(page.getByTestId("stay-card")).toHaveCount(0);
});

/* The browser's push service can't be reached from a test, so its answer is made up; the rest is real. */
test("the reminder can be turned on, moved and turned off", async ({ page, context, request }) => {
  const health = await request.get("/api/health");
  test.skip(!health.ok() || !(await health.json()).server, "built without a database");
  await context.grantPermissions(["notifications"]);
  await page.addInitScript(() => {
    // Headless Chrome says "denied" whatever is granted.
    Object.defineProperty(Notification, "permission", { get: () => "granted" });
    Notification.requestPermission = async () => "granted";
    let sub: unknown = null;
    PushManager.prototype.getSubscription = async () => sub as PushSubscription | null;
    PushManager.prototype.subscribe = async (o) => {
      const key = (o!.applicationServerKey as Uint8Array).slice().buffer;
      const b64 = (n: number) => btoa(String.fromCharCode(...new Uint8Array(n).fill(4))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      const endpoint = `https://fcm.googleapis.com/fcm/send/e2e-${Math.random()}`;
      sub = { endpoint, options: { applicationServerKey: key }, toJSON: () => ({ endpoint, keys: { p256dh: b64(65), auth: b64(16) } }), unsubscribe: async () => ((sub = null), true) };
      return sub as PushSubscription;
    };
  });
  await page.goto("/profile");
  const row = page.getByTestId("stay-reminder");
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/reminders") && r.request().method() === "POST");
  await row.getByRole("button", { name: "Turn on" }).click();
  expect((await saved).status()).toBe(200);
  await expect(row).toHaveAttribute("data-state", "on");
  await expect(row.getByRole("button", { name: /Morning/ })).toHaveAttribute("aria-pressed", "true");

  await row.getByRole("button", { name: /Evening/ }).click();
  await expect(row.getByRole("button", { name: /Evening/ })).toHaveAttribute("aria-pressed", "true");
  const gone = page.waitForResponse((r) => r.url().endsWith("/api/reminders") && r.request().method() === "DELETE");
  await row.getByRole("button", { name: "Turn off" }).click();
  expect((await gone).status()).toBe(200);
  await expect(row).toHaveAttribute("data-state", "off");
});
