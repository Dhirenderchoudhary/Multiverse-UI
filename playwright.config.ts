import { defineConfig } from '@playwright/test'

const port = Number(process.env.PORT || 3128)
const baseURL = 'http://localhost:' + port

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90000,
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'chromium',
      testMatch: '**/*.spec.ts',
      use: {
        browserName: 'chromium',
        permissions: ['clipboard-read', 'clipboard-write'],
        viewport: { width: 1440, height: 960 },
      },
    },
    {
      name: 'webkit',
      testMatch: '**/*.smoke.ts',
      use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
    {
      name: 'firefox',
      testMatch: '**/*.smoke.ts',
      use: { browserName: 'firefox', viewport: { width: 1280, height: 920 } },
    },
  ],
  webServer: {
    command: 'pnpm --filter web start --port ' + port,
    url: baseURL,
    timeout: 90000,
  },
})
