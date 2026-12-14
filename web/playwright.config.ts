import { defineConfig } from '@playwright/test'
import { defineBddConfig } from 'playwright-bdd'

export default defineConfig({
  testDir: defineBddConfig({
    features: 'e2e/features/*.feature',
    steps: 'e2e/steps.ts',
  }),
  use: {
    baseURL: process.env.E2E_URL || 'http://127.0.0.1:3026',
    viewport: { width: 1440, height: 960 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'en-US',
  },
  workers: 2,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
})
