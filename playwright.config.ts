import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  // Timing-driven game bots can stumble on a busy CI runner; one retry there, none locally.
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: process.env.PW_BASE ?? "http://localhost:3100", trace: "retain-on-failure" },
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
