import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { testAdmin } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'

const pid = '00000000-0000-4000-8000-000000000001',
  rid = '00000000-0000-4000-8000-000000000002'
const base = '/portfolios/' + pid + '/tax-reports'
const header = {
  id: rid,
  portfolioId: pid,
  taxYear: 2025,
  createdAtUtc: '2026-01-05T14:00:00Z',
  calculationVersion: 'fifo-uah-v2-remaining-cost',
  isTaxReady: false,
  status: 'Draft',
}
const portfolio = {
  id: pid,
  name: 'Saved portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T14:00:00Z',
}
const draft = {
  ...header,
  replayThroughUtc: null,
  schemaVersion: 'ziapp-draft-report-v1',
  yearPolicyVersion: 'broker-calendar-year-v1',
  roundingPolicyVersion: 'full-decimal-no-filing-rounding-v1',
  inputSha256: 'F'.repeat(64),
  inputs: { portfolio, instruments: [], rates: [], trades: [], splits: [] },
  matches: [],
  totals: {
    grossDifferenceUsd: '0',
    grossDifferenceUah: '0',
    expensesUsd: '0',
    expensesUah: '0',
    profitUsd: '0',
    profitUah: '0',
  },
}
test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAdmin }))
  await page.route('**/api/portfolios/' + pid, (r) =>
    r.fulfill({ json: portfolio }),
  )
  await page.route('**/api' + base + '?*', (r) =>
    r.fulfill({
      json: { items: [header], page: 1, pageSize: 20, totalCount: 1 },
    }),
  )
  await page.route('**/api' + base + '/' + rid, (r) =>
    r.fulfill({ json: draft }),
  )
})
test('annual history and saved details fit all three languages and are accessible', async ({
  page,
}, info) => {
  test.slow()
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  for (const lang of ['en', 'uk', 'ru'] as const) {
    const t = resources[lang].translation
    await page.goto(base + '?year=2025')
    await page.locator('#language').selectOption(lang)
    await expect(page.getByLabel(t['rp.year'])).toHaveValue('2025')
    for (const view of ['history', 'detail']) {
      if (view === 'detail') {
        await page.getByRole('link', { name: new RegExp('2025') }).click()
        await expect(page.getByText(t['rp.noSales'])).toBeVisible()
        await page.getByText(t['rp.calculation']).click()
      }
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
      if (lang === 'uk')
        await page.screenshot({
          path: info.outputPath(view + '.png'),
          fullPage: true,
        })
    }
  }
})
test('history paginates and preserves old runs without saved details', async ({
  page,
}) => {
  await page.route('**/api' + base + '?*', (r) => {
    const q = new URL(r.request().url()).searchParams
    const all = !q.has('taxYear'),
      p = Number(q.get('page'))
    const items =
      all && p === 2
        ? [{ ...header, status: 'LegacySnapshotUnavailable', taxYear: 2020 }]
        : [header]
    return r.fulfill({
      json: { items, page: p, pageSize: 20, totalCount: all ? 21 : 1 },
    })
  })
  await page.goto(base + '?year=2025')
  const filter = page.getByLabel('Show drafts from all years')
  await filter.click()
  await expect(filter).toBeChecked()
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect(page.getByText(/older run has no saved detail/)).toContainText(
    '2020',
  )
  await expect(page.getByRole('link', { name: /Draft for/ })).toHaveCount(0)
  await page.reload()
  await expect(page.getByText(/older run has no saved detail/)).toBeVisible()
})
test('an unavailable comparison or failed download leaves the saved amounts readable', async ({
  page,
}) => {
  await page.route('**/current-status', (r) =>
    r.fulfill({
      json: {
        reportId: rid,
        status: 'CurrentInputsInvalid',
        matchesCurrentInputs: null,
        usesCurrentCalculationVersion: false,
      },
    }),
  )
  await page.route('**/export?format=csv', (r) =>
    r.fulfill({ status: 409, json: { code: 'InvalidSnapshot' } }),
  )
  await page.goto(base + '/' + rid)
  await page
    .getByRole('button', { name: 'Compare with current inputs' })
    .click()
  await expect(
    page.getByText(/Current inputs could not be compared/),
  ).toBeVisible()
  await expect(page.getByText(/earlier calculation version/)).toBeVisible()
  await page.getByRole('button', { name: 'Download CSV' }).click()
  await expect(page.getByRole('alert')).toContainText('integrity check')
  await expect(
    page.getByRole('table', { name: 'Realized result for the report year' }),
  ).toBeVisible()
})
