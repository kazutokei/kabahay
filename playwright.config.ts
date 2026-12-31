import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  use: { baseURL: 'http://localhost:4173', ...devices['Pixel 7'], timezoneId: 'America/New_York' },
  webServer: { command: 'npm start', url: 'http://localhost:4173', reuseExistingServer: true },
})
