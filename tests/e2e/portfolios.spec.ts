import AxeBuilder from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { languages } from '../../src/i18n/languages'
import { resources } from '../../src/i18n/resources'
import { expectRowsStandOut } from './rows'

const row = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Long-term investments',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-12-31T12:00:00Z',
}
const collection = (
  items: (typeof row)[],
  page = 1,
  totalCount = items.length,
) => ({ items, page, pageSize: 20, totalCount })
test.beforeEach(async ({ page }) => {
  await page.route('**/api/portfolios/*/balances', (route) =>
    route.fulfill({
      json: {
        depositsKnownFrom: null,
        depositsKnownThrough: null,
        records: [],
        periods: [],
        summary: null,
      },
    }),
  )
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAccount }),
  )
})

test('portfolio forms and details fit all locales and pass accessibility checks', async ({
  page,
}, info) => {
  test.slow()
  await page.route('**/api/portfolios?*', (route) =>
    route.fulfill({ json: collection([row]) }),
  )
  await page.route('**/api/portfolios/' + row.id, (route) =>
    route.fulfill({ json: row }),
  )
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  for (const { code } of languages) {
    const t = resources[code].translation
    await page.goto('/portfolios')
    await page.locator('#language').selectOption(code)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t['nav.portfolios'],
    )
    for (const screen of ['list', 'details', 'rename', 'confirm', 'create']) {
      if (screen === 'details')
        await page.getByRole('link', { name: /Long-term investments/ }).click()
      if (screen === 'rename')
        await page.getByRole('button', { name: t['pf.rename'] }).click()
      if (screen === 'confirm') {
        await page.getByRole('button', { name: t['pf.cancel'] }).click()
        await page.getByRole('button', { name: t['pf.archive'] }).click()
      }
      if (screen === 'create') await page.goto('/portfolios/new')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      expect(
        (
          await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
            .analyze()
        ).violations,
      ).toEqual([])
      if (screen === 'details' || (code === 'uk' && screen === 'list'))
        await page.screenshot({
          path: info.outputPath(code + '-' + screen + '.png'),
          fullPage: true,
        })
    }
  }
})

test('list can retry, paginate, reset filters and recover from an empty page', async ({
  page,
}) => {
  let offline = true
  await page.route('**/api/portfolios?*', (route) => {
    if (offline) return route.fulfill({ status: 503 })
    const params = new URL(route.request().url()).searchParams
    const number = Number(params.get('page'))
    const archived = params.get('includeArchived') === 'true'
    return route.fulfill({
      json: collection(
        number > 2
          ? []
          : [{ ...row, name: archived ? 'Filtered' : 'Page ' + number }],
        number,
        21,
      ),
    })
  })
  await page.goto('/portfolios')
  await expect(page.getByRole('alert')).toContainText('Could not load')
  offline = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByRole('link', { name: /Page 2/ })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled()
  await page.getByLabel('Include archived portfolios').click()
  await expect(page.getByLabel('Include archived portfolios')).toBeChecked()
  await expect(page.getByRole('link', { name: /Filtered/ })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Previous page' }),
  ).toBeDisabled()
  await page.goto('/portfolios?page=9')
  await page.getByRole('button', { name: 'First page' }).click()
  await expect(page.getByRole('link', { name: /Page 1/ })).toBeVisible()
  await expectRowsStandOut(page.locator('.portfolio-list a'))
})

test('validation, pending writes, CSRF rename, conflict and expired session', async ({
  page,
}) => {
  await page.route('**/api/auth/csrf', (route) =>
    route.fulfill({ json: { token: 'test-portfolio-token' } }),
  )
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  let writes = 0
  await page.route('**/api/portfolios/' + row.id, async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: row })
    expect(route.request().method()).toBe('PUT')
    expect(route.request().headers()['x-csrf-token']).toBe(
      'test-portfolio-token',
    )
    expect(route.request().postDataJSON()).toEqual({ name: 'Existing' })
    writes++
    await gate
    return route.fulfill({ status: writes === 1 ? 409 : 401 })
  })
  await page.goto('/portfolios/' + row.id)
  // The values cannot be loaded here, but the rest of the page works.
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Import trades' })).toBeVisible()
  await page.getByRole('button', { name: 'Rename portfolio' }).click()
  await page.getByLabel('Portfolio name').fill('  ')
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(page.getByRole('alert')).toContainText('up to 200')
  await expect(page.getByLabel('Portfolio name')).toBeFocused()
  await expect(page.getByLabel('Portfolio name')).toHaveAccessibleDescription(
    /up to 200/,
  )
  expect(writes).toBe(0)
  await page.getByLabel('Portfolio name').fill(' Existing ')
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled()
  release()
  await expect(page.getByRole('alert')).toContainText(
    'already have a portfolio',
  )
  expect(writes).toBe(1)
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(page).toHaveURL('/login')
  await expect(page.getByText(row.name)).toHaveCount(0)
})

test('identity changes clear private details and discard the previous edit', async ({
  page,
}) => {
  let changed = false
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: changed ? { ...testAccount, id: 'second-account' } : testAccount,
    }),
  )
  await page.route('**/api/portfolios/' + row.id, (route) =>
    changed ? route.fulfill({ status: 403 }) : route.fulfill({ json: row }),
  )
  await page.goto('/portfolios/' + row.id)
  await page.getByRole('button', { name: 'Rename portfolio' }).click()
  await page.getByLabel('Portfolio name').fill('Unsubmitted private name')
  changed = true
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('alert')).toHaveText(
    resources.en.translation['auth.forbiddenBody'],
  )
  await expect(page.getByLabel('Portfolio name')).toHaveCount(0)
  await expect(page.getByText(row.name)).toHaveCount(0)
})
