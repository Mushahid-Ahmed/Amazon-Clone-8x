import { defineConfig, devices } from "@playwright/test";

const localTarget = process.env.TEST_TARGET === "local";
const localAppURL = "http://127.0.0.1:3000";
const localSupabaseURL = "http://127.0.0.1:54321";
if (localTarget && (
  process.env.STAGING_CONFIRM_NON_PRODUCTION !== "I_CONFIRM_STAGING_ONLY"
  || process.env.LOCAL_SUPABASE_URL !== localSupabaseURL
  || process.env.NEXT_PUBLIC_SUPABASE_URL !== localSupabaseURL
  || process.env.NEXT_PUBLIC_SITE_URL !== localAppURL
  || process.env.BASE_URL
  || process.env.STAGING_BASE_URL
)) {
  throw new Error("TEST_TARGET=local only permits explicitly confirmed localhost app and Supabase URLs.");
}

const baseURL = localTarget
  ? localAppURL
  : (process.env.BASE_URL ?? localAppURL).replace(/\/$/, "");
const isLive = !localTarget && (Boolean(process.env.BASE_URL)
  || process.argv.some((argument) => argument.includes("staging-security.spec.ts")));
const parserOnly = process.argv.some((argument) => argument.includes("search-parser.spec.ts"));
const projects = localTarget
  ? [{
    name: "local",
    retries: 0,
    use: {
      ...devices["Desktop Chrome"],
      viewport: { width: 1440, height: 900 },
      trace: "retain-on-failure" as const,
      screenshot: "only-on-failure" as const,
    },
  }]
  : [
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 } } },
    { name: "tablet", use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 } } },
    { name: "laptop", use: { ...devices["Desktop Chrome"], viewport: { width: 1024, height: 768 } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ];

export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["line"], ["html", { outputFolder: "playwright-report", open: "never" }]] : "list",
  // Against `next dev` the first request to a route is spent compiling it, which
  // regularly exceeds the 5s default and surfaced as intermittent auth failures
  // that vanished on re-run. Assertions still check exact text and URLs.
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    navigationTimeout: 60_000,
    storageState: { cookies: [], origins: [] },
  },
  projects,
  webServer: localTarget
    ? {
      command: "npm run start -- --hostname 127.0.0.1",
      url: localAppURL,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "pipe",
      stderr: "pipe",
    }
    : isLive || parserOnly
      ? undefined
      : { command: "npm run dev -- --hostname 127.0.0.1", url: localAppURL, reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
