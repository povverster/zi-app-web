import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results/e2e',
  testIgnore: '**/*.real.spec.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    locale: 'en-US',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // A missing button fails soon and not at the end of a long test.
    actionTimeout: 15_000,
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 1000 },
      },
    },
    {
      // The accessibility checks of every page cover light colors on the desktop and dark ones here.
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'], colorScheme: 'dark' },
    },
  ],
  webServer: [
    {
      command: 'node tests/e2e/api-stub.mjs',
      url: 'http://127.0.0.1:5510/health/live',
      reuseExistingServer: false,
    },
    {
      command: process.env.PLAYWRIGHT_PREVIEW
        ? 'npm run preview -- --host 127.0.0.1 --port 4173'
        : 'npm run dev -- --host 127.0.0.1 --port 4173',
      url: 'http://127.0.0.1:4173',
      env: { API_PROXY_TARGET: 'http://127.0.0.1:5510' },
      reuseExistingServer: false,
    },
  ],
})
