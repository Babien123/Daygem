import { expect, test } from "@playwright/test";

const box = async (l: import("@playwright/test").Locator) => (await l.boundingBox())!;

/*
 * Phones: Play belongs to the block above it, with or without choices, and never drops to the bottom
 * edge on its own. The leaderboard line under it needs a server, so that part skips without one.
 */
for (const size of [{ width: 360, height: 640 }, { width: 390, height: 844 }, { width: 430, height: 932 }]) {
  for (const [kind, id] of [["no choices", "pop"], ["themes", "outline"], ["levels", "counterweight"], ["nine themes", "flags"]] as const) {
    test(`start screen at ${size.width}x${size.height}, ${kind}: Play sits right under the rest`, async ({ page, request, isMobile }) => {
      test.skip(!isMobile, "phone layout");
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/play/${id}?mode=practice`);
      const play = page.getByRole("button", { name: "Play", exact: true });
      await expect(play).toBeEnabled();
      const above = kind === "no choices" ? page.getByTestId(`fav-${id}`) : page.getByTestId(kind === "levels" ? "difficulty" : "theme-picker");
      const a = await box(above);
      const p = await box(play);
      expect(p.y - (a.y + a.height)).toBeGreaterThanOrEqual(8);
      expect(p.y - (a.y + a.height)).toBeLessThanOrEqual(32);
      expect(p.y + p.height).toBeLessThanOrEqual(size.height);

      const health = await request.get("/api/health");
      if (!health.ok() || !(await health.json()).server) return;
      const peek = page.getByTestId("board-peek");
      const b = await box(peek);
      expect(b.y + b.height).toBeLessThanOrEqual(size.height);
      await peek.click();
      await expect(page.getByTestId("game-board")).toBeInViewport({ ratio: 0.5 });
    });
  }
}
