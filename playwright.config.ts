import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.PW_BASE ?? "http://localhost:3100";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  // Timing-driven game bots can stumble on a busy CI runner; one retry there, none locally.
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL,
    // On phones the other main pages lie ready beside the open one, so most things exist twice in the
    // document. Tests look for them by name, so that is off here; page-swipe.spec.ts turns it back on.
    storageState: { cookies: [], origins: [{ origin: new URL(baseURL).origin, localStorage: [{ name: "daygem:page-swipe", value: "plain" }] }] },
    trace: "retain-on-failure",
  },
  // PW_BASE points the tests at an already running server (e.g. next dev) instead.
  webServer: process.env.PW_BASE
    ? undefined
    : {
        command: "npm run start -- -p 3100",
        url: "http://localhost:3100",
        reuseExistingServer: true,
        timeout: 120_000,
      },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
});
