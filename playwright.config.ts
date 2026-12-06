import { defineConfig, devices } from "@playwright/test"

import { BASE_URL } from "./e2e/env"

const browsers = [
  ["chromium", "Desktop Chrome"],
  ["firefox", "Desktop Firefox"],
  ["webkit", "Desktop Safari"],
  ["phone", "Pixel 7"],
] as const

// E2E_CHANNEL=chrome (or msedge) runs the "chromium" projects in that installed browser.
function browser(name: string, device: (typeof browsers)[number][1]) {
  const channel = name === "chromium" ? process.env.E2E_CHANNEL : undefined
  return { ...devices[device], ...(channel && { channel }) }
}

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
    // Server rules do not depend on the browser, so they run once.
    { name: "server", testDir: "./e2e/server", use: devices["Desktop Chrome"] },
    ...browsers.map(([name, device]) => ({ name, testIgnore: ["server/**", "performance/**"], use: browser(name, device) })),
    // Last, because it fills the database with a thousand tickets.
    ...browsers.map(([name, device]) => ({
      name: `performance-${name}`,
      testDir: "./e2e/performance",
      use: browser(name, device),
      dependencies: ["server", ...browsers.map(([other]) => other)],
    })),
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
