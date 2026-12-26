import { defineConfig } from '@playwright/test'

// Created by `npm run env:test`. The site must be built with the same values: `npm run build:test`.
process.loadEnvFile('.env.test.local')

const baseURL = 'http://localhost:3100'
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 4,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
  webServer: [
    {
      command: 'node tests/support/telegram.mjs',
      url: 'http://127.0.0.1:3199/messages',
    },
    { command: 'npm run start -- --port 3100', url: baseURL, timeout: 60000 },
  ],
})
