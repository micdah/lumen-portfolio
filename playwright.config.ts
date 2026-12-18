import { defineConfig, devices } from '@playwright/test'

// Set by test/stack/stack.sh, which starts the site and restores its snapshot.
const baseURL: string = process.env.WP_BASE_URL ?? 'http://localhost:8891'
export const adminState = '.cache/playwright/admin.json'

export default defineConfig({
  testDir: 'test/integration',
  forbidOnly: Boolean(process.env.CI),
  // A flaky test is a bug to fix, never something to retry (ADR 0005).
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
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
      dependencies: ['login'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: adminState,
      },
    },
  ],
})
