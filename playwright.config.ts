import { defineConfig, devices } from '@playwright/test'

// Set by test/stack/stack.sh, which starts the site and restores its snapshot.
const baseURL: string = process.env.WP_BASE_URL ?? 'http://localhost:8891'
export const adminState = '.cache/playwright/admin.json'
const siteWide = '**/templates/default.test.ts'

export default defineConfig({
  testDir: 'test/integration',
  forbidOnly: Boolean(process.env.CI),
  // A flaky test is a bug to fix, never something to retry (ADR 0005).
  retries: 0,
  // Names every test file that takes longer than this, locally and as CI
  // annotations, so a slow test is noticed before the suite is.
  reportSlowTests: { max: 0, threshold: 30_000 },
  // CI's test summary reads the JUnit reports (test/summary/).
  reporter: [
    ...(process.env.CI ? [['github'] as const] : []),
    ['list'],
    ['junit', { outputFile: 'reports/junit/playwright.xml' }],
  ],
  use: {
    baseURL,
    trace: 'off',
  },
  projects: [
    {
      name: 'login',
      testMatch: 'login.setup.ts',
    },
    {
      name: 'chromium',
      testMatch: '**/*.test.ts',
      testIgnore: siteWide,
      dependencies: ['login'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: adminState,
      },
    },
    {
      // Changes settings every test sees, so it runs after the others, and
      // only once they pass.
      name: 'site-wide',
      testMatch: siteWide,
      dependencies: ['chromium'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: adminState,
      },
    },
  ],
})
