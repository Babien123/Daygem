import { expect, type Page, test } from "@playwright/test";

const puzzleOf = (d: Date) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 15)) / 86_400_000) + 1;

interface R {
  gameId: string;
  mode: "daily" | "practice" | "ghost";
  puzzle?: number;
  score: number;
  finishedAt?: string;
}
async function seed(page: Page, rs: R[]) {
  const full = rs.map((r, i) => ({ seed: `x${i}`, rounds: [{ quality: 0.9, points: r.score }, { quality: 0.5, points: 0 }], durationMs: 30_000, finishedAt: new Date(Date.now() - (rs.length - i) * 60_000).toISOString(), ...r }));
  await page.addInitScript((data) => {
    if (!localStorage.getItem("ff:v1:results")) localStorage.setItem("ff:v1:results", data);
  }, JSON.stringify(full));
}

/** Loses an Echo run at level 2 (after one correct level). */
async function loseEcho(page: Page) {
  const lit = page.locator('button[data-lit="true"]');
  await expect(lit).toHaveCount(1, { timeout: 5000 });
  const label = await lit.getAttribute("aria-label");
  await expect(page.getByRole("button", { name: label! })).toBeEnabled({ timeout: 5000 });
  await page.getByRole("button", { name: label! }).dispatchEvent("pointerdown");
  await expect(page.getByTestId("round")).toHaveText(/^2/, { timeout: 5000 });
  await expect(page.getByRole("button", { name: label! })).toBeEnabled({ timeout: 8000 });
  const other = label === "Tile 1" ? "Tile 2" : "Tile 1";
  await page.getByRole("button", { name: other, exact: true }).dispatchEvent("pointerdown");
}

test("home leads with one big block: today's three, streak and league", async ({ page, isMobile }) => {
  await page.goto("/");
  const hero = page.getByTestId("today-hero");
  await expect(hero).toBeVisible();
  if (isMobile) {
    // Phones: streak and league live in the top bar, today's three are a pile of cards.
    await expect(page.getByTestId("header-streak")).toBeVisible();
    await expect(page.getByTestId("header-league")).toContainText("#");
  } else {
    await expect(hero.getByTestId("hero-streak")).toBeVisible();
    await expect(hero.getByTestId("hero-league")).toContainText("#");
  }
  await expect(hero.getByTestId("toughest")).toHaveCount(1);
  await expect(hero.locator('a[href*="?mode=daily"]')).toHaveCount(3);
});

test("an alive streak warns in the evening, and the flame grows", async ({ page }) => {
  const now = new Date(2026, 11, 30, 20, 15, 0);
  await page.clock.setFixedTime(now);
  const p = puzzleOf(now);
  // Played the eight days before today: an 8-day streak, today not yet played.
  await seed(page, Array.from({ length: 8 }, (_, i) => ({ gameId: "echo", mode: "daily" as const, puzzle: p - 8 + i, score: 500 })).filter((r) => r.puzzle! >= 1));
  await page.goto("/daily");
  await expect(page.getByTestId("streak-risk")).toContainText("in danger");
  await expect(page.getByTestId("streak-card").getByTestId("streak-flame")).toHaveAttribute("data-level", "3");
  await expect(page.getByTestId("streak-goal")).toContainText("8 / 14");
});

test("a 3-day streak milestone is celebrated on the results screen", async ({ page }) => {
  // Find a day (from the 3rd puzzle on) whose set includes Echo, which finishes quickly.
  let day: Date | null = null;
  for (let d = 3; d < 40 && !day; d++) {
    const t = new Date(2026, 11, 14 + d, 12, 0, 0);
    await page.clock.setFixedTime(t);
    await page.goto("/daily");
    await expect(page.locator('a[href*="?mode=daily"]').first()).toBeVisible();
    if (await page.locator('a[href="/play/echo?mode=daily"]').count()) day = t;
  }
  expect(day).not.toBeNull();
  const p = puzzleOf(day!);
  await page.evaluate((rs) => localStorage.setItem("ff:v1:results", JSON.stringify(rs)), [p - 2, p - 1].map((puzzle, i) => ({ gameId: "landmass", mode: "daily", puzzle, score: 400, seed: `s${i}`, rounds: [{ quality: 0.5, points: 400 }], durationMs: 30000, finishedAt: new Date(day!.getTime() - (2 - i) * 86_400_000).toISOString() })));
  await page.goto("/play/echo?mode=daily");
  await page.getByRole("button", { name: "Play daily challenge" }).click();
  await loseEcho(page);
  // It opens after the score has counted up (and after the gem on a full set), so allow for that.
  await expect(page.getByTestId("streak-celebration")).toContainText("3", { timeout: 12_000 });
  await page.getByRole("button", { name: "Keep it going" }).click();
  await expect(page.getByTestId("streak-celebration")).toHaveCount(0);
});

test("results show a percentile and a tip, and new achievements pop up", async ({ page }) => {
  await seed(page, [300, 500, 800].map((score) => ({ gameId: "echo", mode: "practice" as const, score })));
  await page.goto("/play/echo?mode=practice");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await loseEcho(page);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId("percentile")).toContainText("of your 3 earlier runs");
  await expect(page.getByTestId("tip")).toContainText("Tip.");
});

test("echo on Easy forgives one mistake", async ({ page }) => {
  await page.goto("/play/echo?mode=practice");
  await page.getByTestId("difficulty").getByRole("radio", { name: /Easy/ }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByText(/spare life ready/)).toBeVisible({ timeout: 8000 });
  await loseEcho(page);
  await expect(page.getByTestId("echo-retry")).toBeVisible();
  await expect(page.getByText(/no spare life/)).toBeVisible({ timeout: 8000 });
});

test("tint, crowns and quickfire offer three difficulties", async ({ page }) => {
  for (const id of ["tint", "crowns", "quickfire"]) {
    await page.goto(`/play/${id}?mode=practice`);
    await expect(page.getByTestId("difficulty").getByRole("radio")).toHaveCount(3);
  }
  await page.getByTestId("difficulty").getByRole("radio", { name: /Hard/ }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.getByText("Free play · Hard")).toBeVisible({ timeout: 5000 });
});

test("rivals have a look and a personality", async ({ page }) => {
  await page.goto("/leagues");
  const name = page.getByTestId("group-table").getByTestId("rival-name").first();
  await name.click();
  const card = page.getByTestId("rival-card");
  await expect(card).toBeVisible();
  await expect(card).toContainText(/Steady|Streaky|On the rise|Specialist|Night owl/);
  await expect(card).toContainText("Practice rival");
});

test("profile shows strengths, a calendar and what's almost unlocked", async ({ page, isMobile }) => {
  const p = puzzleOf(new Date());
  await seed(page, [
    { gameId: "echo", mode: "daily", puzzle: p, score: 900 },
    { gameId: "tint", mode: "practice", score: 300 },
    { gameId: "tint", mode: "practice", score: 350 },
    { gameId: "landmass", mode: "practice", score: 1200 },
    { gameId: "landmass", mode: "practice", score: 1500 },
  ]);
  await page.goto("/profile");
  await expect(page.getByTestId("strengths")).toContainText("Strongest");
  // Phones show the days in the streak week and the month's display case instead of the heat calendar.
  if (isMobile) await expect(page.getByTestId("you-hero")).toBeVisible();
  else await expect(page.getByTestId("calendar")).toContainText("1 day played");
  await expect(page.getByTestId("almost")).toBeVisible();
});

test("weekly report and archive", async ({ page }) => {
  const sunday = new Date(2026, 11, 20, 12, 0, 0);
  await page.clock.setFixedTime(sunday);
  await seed(page, [
    { gameId: "echo", mode: "daily", puzzle: 3, score: 900, finishedAt: "2026-12-17T10:00:00Z" },
    { gameId: "tint", mode: "daily", puzzle: 4, score: 300, finishedAt: "2026-12-18T10:00:00Z" },
  ]);
  await page.goto("/");
  await expect(page.getByTestId("report-teaser")).toBeVisible();
  await page.getByTestId("report-teaser").click();
  await expect(page.getByTestId("report")).toContainText("2 days played");
  await page.goto("/archive");
  await expect(page.getByTestId("archive-5")).toBeVisible();
  await expect(page.getByTestId("archive-1")).toBeVisible();
  await page.getByTestId("archive-5").getByRole("link").first().click();
  await expect(page.getByTestId("ghost-intro")).toBeVisible();
});

test("a ghost duel ends with a replay of both runs", async ({ page }) => {
  // Find a day whose ghost duels include Echo.
  let found = false;
  for (let d = 1; d < 30 && !found; d++) {
    const day = new Date();
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() + d);
    await page.clock.setFixedTime(day);
    await page.goto("/daily");
    await expect(page.locator('a[data-testid^="duel-"]').first()).toBeVisible();
    found = (await page.getByTestId("duel-echo").count()) > 0;
  }
  expect(found).toBe(true);
  await page.getByTestId("duel-echo").click();
  await page.getByRole("button", { name: "Start the duel" }).click();
  await loseEcho(page);
  await expect(page.getByTestId("duel-replay")).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId("duel-result")).toBeVisible();
});
