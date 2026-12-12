import { defineConfig, devices } from '@playwright/test'
if (!process.env.ZIAPP_DISPOSABLE_AUTH_TEST)
  throw new Error(
    'Use npm run test:auth:real; never point this suite at a personal database.',
  )
export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results/real-api',
  testMatch: '**/*.real.spec.ts',
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4174',
    locale: 'en-US',
    // Do not retain network traces containing authentication credentials/tokens.
    trace: 'off',
    video: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'real-api-chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command:
      process.env.PLAYWRIGHT_PREVIEW === '1'
        ? 'npm run preview -- --host 127.0.0.1 --port 4174'
        : 'npm run dev -- --host 127.0.0.1 --port 4174',
    url: 'http://127.0.0.1:4174',
    env: { API_PROXY_TARGET: 'http://127.0.0.1:5511' },
    reuseExistingServer: false,
  },
})
