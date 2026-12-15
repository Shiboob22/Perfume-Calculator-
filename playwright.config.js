import { defineConfig, devices } from "@playwright/test";

// End-to-end tests against the production build (npm run build), served
// the way Vercel serves it (scripts/serve-dist.mjs). Locally they drive the
// installed Google Chrome; CI installs Playwright's Chromium.
// CHROMIUM_PATH points at a Chromium already on the machine (a cloud container).
const channel = process.env.CI || process.env.CHROMIUM_PATH ? undefined : "chrome";
const launchOptions = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  // Linux visual baselines use the same browser and font environment as CI.
  snapshotPathTemplate: process.platform === "linux"
    ? "{testDir}/__screenshots__/linux/{projectName}/{arg}{ext}"
    : "{testDir}/__screenshots__/{projectName}/{arg}{ext}",
  // Every spec starts with the Bench tour already seen (it would start by
  // itself on a first visit); e2e/bench-tour.spec.js clears it.
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure", storageState: "e2e/state/tour-seen.json" },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], channel, launchOptions } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel, launchOptions } },
  ],
  webServer: {
    command: "node scripts/serve-dist.mjs",
    url: "http://localhost:4173/",
    reuseExistingServer: !process.env.CI,
  },
});
