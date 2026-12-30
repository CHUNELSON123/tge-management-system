import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.TGE_TEST_BASE_URL;
if (!baseURL) throw new Error("TGE_TEST_BASE_URL is required.");
const parsedBaseURL = new URL(baseURL);
if (parsedBaseURL.protocol !== "https:" || !parsedBaseURL.hostname.endsWith(".code.run")) {
  throw new Error("Playwright is restricted to HTTPS Northflank testing URLs ending in .code.run.");
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: { baseURL: parsedBaseURL.origin, trace: "retain-on-failure", screenshot: "only-on-failure", video: "retain-on-failure", actionTimeout: 10_000, navigationTimeout: 30_000 },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-mobile", use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" } },
  ],
  outputDir: "test-results",
});
