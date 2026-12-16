import { expect, type Page, test } from "@playwright/test";

const SHOTS = process.env.SHOTS ? "scratch/shots" : null;
async function shot(page: Page, name: string, isMobile: boolean) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${isMobile ? "mobile" : "desktop"}.png` });
}
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}?mode=practice`);
  await page.getByRole("button", { name: "Play", exact: true }).click();
}

test("Tempo: count-in, then keep the beat in silence", async ({ page, isMobile }) => {
  await start(page, "tempo");
  const pad = page.getByTestId("tempo-pad");
  for (let r = 1; r <= 5; r++) {
    await expect(page.getByTestId("round")).toHaveText(new RegExp(`^${r} /`));
    const bpm = Number((await page.getByText(/^\d+ BPM$/).textContent())!.split(" ")[0]);
    const period = 60_000 / bpm;
    await pad.dispatchEvent("pointerdown");
    if (r === 1) {
      await page.waitForTimeout(700);
      await shot(page, "tempo-count", isMobile);
    }
    await expect(pad).toHaveAttribute("data-phase", "tap", { timeout: 5000 });
    await page.waitForTimeout(period / 2);
    for (let b = 0; b < 8; b++) {
      await pad.dispatchEvent("pointerdown");
      await page.waitForTimeout(period - 4);
    }
    await expect(page.getByRole("button", { name: r < 5 ? /^Next tempo/ : /^See results/ })).toBeVisible({ timeout: 4000 });
    if (r === 1) await shot(page, "tempo-result", isMobile);
    await page.getByRole("button", { name: r < 5 ? /^Next tempo/ : /^See results/ }).click();
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Pitch: higher or lower until three misses", async ({ page, isMobile }) => {
  await start(page, "pitch");
  await page.getByRole("button", { name: /Tap to listen/ }).click();
  const stage = page.getByTestId("pitch-stage");
  for (let i = 0; i < 6; i++) {
    await expect(page.getByRole("button", { name: /Higher/ })).toBeEnabled({ timeout: 5000 });
    const up = (await stage.getAttribute("data-answer")) === "up";
    await page.getByRole("button", { name: up ? /Higher/ : /Lower/ }).dispatchEvent("pointerdown");
    if (i === 2) await shot(page, "pitch-reveal", isMobile);
    await expect(stage).toHaveAttribute("data-phase", /play|ask/, { timeout: 4000 });
  }
  await expect(page.getByTestId("round")).toHaveText("6");
  for (let miss = 0; miss < 3; miss++) {
    await expect(page.getByRole("button", { name: /Higher/ })).toBeEnabled({ timeout: 5000 });
    const up = (await stage.getAttribute("data-answer")) === "up";
    await page.getByRole("button", { name: up ? /Lower/ : /Higher/ }).dispatchEvent("pointerdown");
  }
  await expect(page.getByLabel("0 lives left")).toBeAttached();
  await shot(page, "pitch-over", isMobile);
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});

test("Refrain: play the tune back as it grows, then miss out", async ({ page, isMobile }) => {
  await start(page, "refrain");
  await page.getByRole("button", { name: /Tap to listen/ }).click();
  const stage = page.getByTestId("refrain-stage");
  for (let level = 2; level <= 5; level++) {
    await expect(page.getByTestId("round")).toHaveText(String(level));
    if (level === 2) {
      await page.waitForTimeout(650);
      await shot(page, "refrain-listen", isMobile);
    }
    await expect(stage).toHaveAttribute("data-phase", "play", { timeout: 8000 });
    const seq = (await stage.getAttribute("data-seq"))!;
    for (const k of seq) await page.getByRole("button", { name: `Key ${Number(k) + 1}`, exact: true }).dispatchEvent("pointerdown");
    await expect(stage).toHaveAttribute("data-phase", "cleared");
    if (level === 4) await shot(page, "refrain-cleared", isMobile);
  }
  for (let miss = 0; miss < 3; miss++) {
    await expect(stage).toHaveAttribute("data-phase", "play", { timeout: 9000 });
    const first = Number((await stage.getAttribute("data-seq"))![0]);
    await page.getByRole("button", { name: `Key ${((first + 1) % 5) + 1}`, exact: true }).dispatchEvent("pointerdown");
  }
  await expect(page.getByTestId("final-score")).toBeVisible({ timeout: 8000 });
});
