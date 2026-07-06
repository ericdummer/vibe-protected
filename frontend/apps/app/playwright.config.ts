import { defineConfig, devices } from "@playwright/test"
import { config } from "dotenv"

// Load root .env first (DEV_SEED_PASSWORD, etc.), then test infrastructure config,
// then .env.local for host-only overrides (highest precedence).
config({ path: "../../../.env" })
config({ path: "../../../.env.test" })
config({ path: ".env.local", override: true })

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/global-setup.ts",
  timeout: 60_000,
  // Tests run against `next dev`, where the first visit to a route triggers a
  // webpack compile (~5s idle, longer under parallel workers). The Playwright
  // default 5s expect timeout loses that race, so give assertions headroom.
  expect: { timeout: 15_000 },
  // One worker only: with parallel workers, an on-demand compile triggered by
  // one worker makes the webpack dev client in other workers' pages do a full
  // reload — canceling in-flight navigations and resetting form state mid-test.
  workers: 1,
  retries: 0,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3001",
    ...devices["Desktop Chrome"],
  },
  // Skip local dev server when pointing at a remote environment
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "next dev --webpack --port 3001",
        url: "http://localhost:3001",
        // When bypass auth is active we need a fresh server that inherited
        // NEXTAUTH_TEST_BYPASS=true from the shell — reusing a server started
        // without that var causes the test-signin route to return 404.
        reuseExistingServer: process.env.NEXTAUTH_TEST_BYPASS !== "true",
        timeout: 60_000,
      },
})
