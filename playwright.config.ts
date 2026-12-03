import { defineConfig, devices } from "@playwright/test"

import { BASE_URL } from "./e2e/env"

export default defineConfig({
  testDir: "./e2e",
  // One session per user: parallel tests would sign each other out.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: BASE_URL, locale: "pl-PL", trace: "retain-on-failure" },
  // Ch. 22: Chrome and Edge (Chromium), Firefox, Safari (WebKit) and a phone screen.
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "webkit", use: devices["Desktop Safari"] },
    { name: "phone", use: devices["Pixel 7"] },
  ],
  webServer: {
    command: "npx tsx e2e/start-server.ts",
    url: `${BASE_URL}/login`,
    reuseExistingServer: false,
    timeout: 240_000,
    stdout: "ignore",
    stderr: "pipe",
  },
  globalTeardown: "./e2e/global-teardown.ts",
})
