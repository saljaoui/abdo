import { defineConfig } from '@playwright/test'
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:3100'
export default defineConfig({
  testDir: 'tests',
  use: {
    baseURL,
    reducedMotion: 'reduce',
    launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npm run start -- --hostname 127.0.0.1 --port 3100',
        url: baseURL,
        timeout: 120000,
        env: { ORDER_DIRECTORY: '.data/tests' },
      },
})
