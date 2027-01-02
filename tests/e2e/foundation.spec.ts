import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { resources } from '../../src/i18n/resources'
import { languages } from '../../src/i18n/languages'
import { testAccount, testAdmin } from '../../src/test/accounts'

// Foundation-only screens use an explicit authenticated fixture. Real auth has its own suite.
test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAccount }),
  )
})

test('language choice persists; all locales fit and pass automated accessibility checks', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  for (const language of languages) {
    const text = resources[language.code].translation
    await page.getByRole('combobox').selectOption(language.code)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      text['nav.overview'],
    )
    await expect(page.locator('html')).toHaveAttribute('lang', language.code)
    await page.reload()
    await expect(page.getByRole('combobox')).toHaveValue(language.code)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      text['nav.overview'],
    )
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
      ).violations,
    ).toEqual([])
    await page.screenshot({
      path: testInfo.outputPath('overview-' + language.code + '.png'),
      fullPage: true,
    })
  }
})

test('the menu ends with the app version, below the last link', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  const version = page.getByText(/^Version \d+\.\d+\.\d+$/)
  const mobile = testInfo.project.name.startsWith('mobile')
  if (mobile) {
    await expect(version).toBeHidden()
    await page.getByRole('button', { name: 'Menu' }).click()
  }
  const width = page.viewportSize()!.width
  for (const height of [1000, 430]) {
    await page.setViewportSize({ width, height })
    await version.scrollIntoViewIfNeeded()
    await expect(version).toBeInViewport()
    const last = (await page.locator('.nav-item').last().boundingBox())!
    const text = (await version.boundingBox())!
    expect(text.y).toBeGreaterThanOrEqual(last.y + last.height)
    // On a computer it stays at the bottom of the window.
    if (!mobile && height === 1000) expect(text.y).toBeGreaterThan(900)
  }
})

test('deep links reload; explicit checks use the real Vite proxy to the isolated stub', async ({
  page,
}, testInfo) => {
  await page.goto('/connection')
  await page.reload()
  await expect(page.getByText('Not checked', { exact: true })).toHaveCount(2)
  const api = (await page
    .getByRole('region', { name: 'Application API' })
    .boundingBox())!
  const database = (await page
    .getByRole('region', { name: 'Database readiness' })
    .boundingBox())!
  // Side by side on desktop, one below the other on a phone, always apart.
  expect(
    testInfo.project.name.includes('mobile')
      ? database.y - api.y - api.height
      : database.x - api.x - api.width,
  ).toBeGreaterThanOrEqual(12)
  await page.getByRole('button', { name: 'Check connection' }).click()
  await expect(page.getByRole('status')).toContainText('Both checks passed')
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
    ).violations,
  ).toEqual([])
  await page.screenshot({
    path: testInfo.outputPath('connection.png'),
    fullPage: true,
  })
})

test('an administrator sees the versions of the web app and the API', async ({
  page,
}) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAdmin }),
  )
  await page.route('**/api/admin/version', (route) =>
    route.fulfill({ status: 404, json: {} }),
  )
  await page.goto('/connection')
  const versions = page.getByRole('region', { name: 'Versions' })
  await expect(versions).toContainText('Unknown')
  await page.route('**/api/admin/version', (route) =>
    route.fulfill({ json: { version: '2.3.4' } }),
  )
  await versions.getByRole('button', { name: 'Try again' }).click()
  await expect(versions.getByText('2.3.4', { exact: true })).toBeVisible()
  await expect(versions.getByText('Unknown')).toBeHidden()
  for (const { code } of languages) {
    await page.locator('#language').selectOption(code)
    await expect(
      page.getByRole('heading', {
        name: resources[code].translation['system.versions'],
        exact: true,
      }),
    ).toBeVisible()
    await expect(page.getByText('2.3.4', { exact: true })).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
  }
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
    ).violations,
  ).toEqual([])
})

test('connection failure, in-flight state and recovery are visible', async ({
  page,
}) => {
  let release: (() => void) | undefined
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/health{,/live}', async (route) => {
    await gate
    await route.fulfill({
      status: 503,
      contentType: 'text/plain',
      body: 'Unhealthy',
    })
  })
  await page.goto('/connection')
  await page.getByRole('button', { name: 'Check connection' }).click()
  await expect(page.getByRole('button', { name: 'Checking…' })).toBeDisabled()
  release?.()
  await expect(page.getByRole('status')).toContainText(
    'The API could not be reached',
  )
  await page.unroute('**/health{,/live}')
  await page.getByRole('button', { name: 'Check again' }).click()
  await expect(page.getByRole('status')).toContainText('Both checks passed')
})

test('keyboard skip link, route focus and unknown routes work', async ({
  page,
}) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('link', { name: 'Skip to content' }),
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('link', { name: 'My account', exact: true }).click()
  await expect(page.getByRole('main')).toBeFocused()
  await page.goto('/not-built')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'This page is not here yet.',
  )
  await page.getByRole('link', { name: 'Back to overview' }).click()
  await expect(page).toHaveURL('/')
})

test('a page opens at its top, also from the middle of another page', async ({
  page,
}) => {
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  const top = () => page.evaluate(() => window.scrollY)
  for (const name of ['My account', 'Overview', 'My account']) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    if (await menu.isVisible()) await menu.click()
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveTitle(name + ' · ZiApp')
    await expect(page.getByRole('main')).toBeFocused()
    expect(await top(), name).toBe(0)
  }
})

test('proxy preserves HttpOnly cookie flags, request headers and decimal strings', async ({
  page,
  context,
}) => {
  await page.goto('/')
  const probe = () =>
    page.evaluate(async () => {
      const response = await fetch('/api/test-proxy', {
        credentials: 'same-origin',
        headers: { 'X-CSRF-TOKEN': 'test-only-token' },
      })
      return response.json() as Promise<{
        cookieReceived: boolean
        csrfReceived: boolean
        exactValue: string
      }>
    })
  expect((await probe()).cookieReceived).toBe(false)
  const result = await probe()
  expect(result.cookieReceived).toBe(true)
  expect(result.csrfReceived).toBe(true)
  expect(result.exactValue).toBe('-10000.000000000000000000000000001')
  expect(
    (await context.cookies()).find((cookie) => cookie.name === 'ziapp_test'),
  ).toMatchObject({
    httpOnly: true,
    sameSite: 'Lax',
  })
  expect(await page.evaluate(() => document.cookie)).not.toContain('ziapp_test')
})

test('all languages fit a 320px viewport on both pages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  for (const path of ['/', '/connection']) {
    await page.goto(path)
    for (const language of languages) {
      await page.getByRole('combobox').selectOption(language.code)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true)
    }
  }
})
