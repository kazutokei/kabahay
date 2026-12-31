import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Some Windows machines stall when several browsers load localhost at once. One is reliable and quick.
  workers: Number(process.env.E2E_WORKERS ?? 1),
  timeout: 15_000,
  use: {
    baseURL: 'http://localhost:4173',
    ...devices['Pixel 7'],
    // Not Philippine time, so any time zone mistake shows up.
    timezoneId: 'America/New_York',
  },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://localhost:4173', reuseExistingServer: true },
})
