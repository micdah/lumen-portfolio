import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.spec.{ts,tsx}', 'test/**/*.spec.ts'],
    // CI's test summary reads the JUnit reports (test/summary/).
    reporters: [
      'default',
      ['junit', { outputFile: 'reports/junit/vitest.xml' }],
    ],
  },
})
