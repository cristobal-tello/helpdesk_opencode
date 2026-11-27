import { defineConfig, devices } from "@playwright/test";

// In Docker the app is reached through the Compose network (`http://client:5174`)
// and the stack is already up, so Playwright must not spawn its own servers.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5174";
const skipWebServer = process.env.PLAYWRIGHT_SKIP_WEBSERVER === "1";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["html", { outputFolder: "./e2e/playwright-report" }]],
  outputDir: "./e2e/test-results",

  use: {
    baseURL,
    trace: "on-first-retry",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  webServer: skipWebServer
    ? undefined
    : [
        {
          command: "bun run dev:server",
          url: "http://localhost:3002/api/health",
          reuseExistingServer: !process.env.CI,
        },
        {
          command: "bun run dev:client",
          url: "http://localhost:5174",
          reuseExistingServer: !process.env.CI,
        },
      ],
});
