import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests: a real browser against the real Next.js app and FastAPI API.
 * Ports differ from dev (3000 / 8000) so a running `npm run dev` is never touched.
 * Run with `npm run e2e` (see docs/testing.md).
 */
const WEB_PORT = 3010;
const API_PORT = 8010;
const API_URL = `http://localhost:${API_PORT}`;
const WEB_URL = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  // Tests share one seeded database and some will change it, so run them one at a time.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // Fresh e2e.db, seeded as of today, then uvicorn.
      command: "../scripts/e2e_api.sh",
      url: `${API_URL}/health`,
      env: { E2E_API_PORT: String(API_PORT), CORS_ORIGINS: WEB_URL },
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      // A production build: closer to what users get than `next dev`, and no on-demand compiling mid-test.
      // The build rewrites next-env.d.ts to point at .next-e2e; restore it so runs leave git clean.
      command: `npx next build && git checkout -q -- next-env.d.ts && npx next start --port ${WEB_PORT}`,
      url: `${WEB_URL}/login`,
      env: { NEXT_DIST_DIR: ".next-e2e", API_URL, NEXT_PUBLIC_API_URL: API_URL },
      reuseExistingServer: false,
      timeout: 300_000,
    },
  ],
});
