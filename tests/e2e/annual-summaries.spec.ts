import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { resources } from '../../src/i18n/resources'
import { testAccount } from '../../src/test/accounts'
import { pid, rid, draft, portfolio } from './report-fixture'
const aid = '00000000-0000-4000-8000-000000000010'
const meta = {
  id: aid,
  taxYear: 2025,
  status: 'Draft',
  isTaxReady: false,
  createdAtUtc: draft.createdAtUtc,
}
const inputs = {
  taxYear: 2025,
  reports: [
    { portfolioId: pid, reportId: rid, brokerAccountReference: 'Account A' },
  ],
  portfolioCoverageConfirmed: true,
  noOverlapConfirmed: true,
  externalCoverage: 'Unknown',
  externalInvestments: [],
  priorLossCoverage: 'None',
  priorLossClaims: [],
}
const summary = {
  ...meta,
  schemaVersion: 'ziapp-annual-preparation-v1',
  inputs,
  portfolioInventory: [portfolio],
  omittedPortfolioIds: [],
  sourceReports: [{ snapshotSha256: 'A'.repeat(64), report: draft }],
  selectedReportsSubtotal: draft.totals,
  externalProfitSubtotalUah: null,
  reviewIssues: ['ExternalCoverageUnknown', 'LegalReviewPending'],
}
const list = (items: unknown[], page = 1, totalCount = items.length) => ({
  items,
  page,
  pageSize: 20,
  totalCount,
})
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-31T12:00:00Z'))
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/portfolios?*', (r) =>
    r.fulfill({ json: list([portfolio]) }),
  )
  await page.route('**/api/portfolios/' + pid + '/tax-reports?*', (r) =>
    r.fulfill({ json: list([draft]) }),
  )
  await page.route('**/api/annual-summaries?*', (r) =>
    r.fulfill({ json: list([meta]) }),
  )
  await page.route('**/api/annual-summaries/' + aid, (r) =>
    r.fulfill({ json: summary }),
  )
})
test('summary history, form and saved detail are accessible in English, Ukrainian and Russian', async ({
  page,
}, info) => {
  test.slow()
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  for (const lang of ['en', 'uk', 'ru'] as const) {
    const t = resources[lang].translation
    await page.goto('/annual-summaries')
    await page.locator('#language').selectOption(lang)
    const heading = page.getByRole('heading', { level: 1 })
    const intro = page.getByText(t['an.scope'])
    const create = page.getByRole('link', { name: t['an.create'] })
    await expect(create).toBeVisible()
    // The title, its text and the button must not touch each other.
    for (const [above, below] of [
      [heading, intro],
      [intro, create],
    ] as const) {
      const top = (await above.boundingBox())!
      expect(
        (await below.boundingBox())!.y - top.y - top.height,
      ).toBeGreaterThanOrEqual(12)
    }
    for (const view of ['history', 'form', 'detail']) {
      if (view === 'form') {
        await page.getByRole('link', { name: t['an.create'] }).click()
        await expect(page.getByLabel(t['rp.year'])).toHaveValue('2025')
        await page.getByLabel(t['an.choosePortfolio']).selectOption(pid)
        await page.getByRole('radio').check()
        await page.getByLabel(t['an.externalCoverage']).selectOption('Provided')
        await page.getByLabel(t['an.priorCoverage']).selectOption('Provided')
      }
      if (view === 'detail') {
        await page.goto('/annual-summaries/' + aid)
        await expect(
          page.getByRole('table', { name: t['an.subtotal'] }),
        ).toBeVisible()
      }
      await expect(
        page.getByRole('heading', {
          name:
            view === 'history'
              ? t['an.history']
              : view === 'form'
                ? t['an.review']
                : t['an.reviewIssues'],
          exact: true,
        }),
      ).toBeVisible()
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
      if (lang === 'uk' && view !== 'history')
        await page.screenshot({
          path: info.outputPath(view + '.png'),
          fullPage: true,
        })
    }
  }
})
test('another year starts with an empty form and its own drafts', async ({
  page,
}) => {
  let body: unknown
  await page.route('**/api/portfolios/' + pid + '/tax-reports?*', (r) => {
    const taxYear = Number(
      new URL(r.request().url()).searchParams.get('taxYear'),
    )
    return r.fulfill({ json: list([{ ...draft, taxYear }]) })
  })
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'summary-csrf' } }),
  )
  await page.route('**/api/annual-summaries', (r) => {
    body = r.request().postDataJSON()
    return r.fulfill({ status: 409, json: { code: 'KnownOverlap' } })
  })
  await page.goto('/annual-summaries/new')
  const year = page.getByLabel('Report year')
  await expect(year).toHaveValue('2025')
  await page.getByLabel('Choose a portfolio').selectOption(pid)
  await page.getByRole('radio').check()
  await expect(page.getByText('Selected portfolios (1)')).toBeVisible()
  await year.selectOption('2026')
  await expect(page).toHaveURL(/\?year=2026$/)
  await expect(page.getByText('Selected portfolios (0)')).toBeVisible()
  await page.getByLabel('Choose a portfolio').selectOption(pid)
  await expect(
    page.getByRole('link', { name: /Open annual portfolio drafts/ }),
  ).toHaveAttribute('href', /\?year=2026$/)
  await page.getByRole('radio').check()
  await page.getByLabel('Prior-loss coverage').selectOption('Provided')
  await expect(page.getByLabel('Year the loss arose')).toHaveValue('2025')
  await page.getByLabel('Loss claimed (UAH)').fill('10')
  await page.getByLabel('Previously used (UAH)').fill('0')
  await page.getByLabel('Supporting document reference').fill('2025 report')
  await page.getByLabel(/I reviewed the selected/).check()
  await page.getByLabel(/I checked the selected/).check()
  await page.getByRole('button', { name: 'Save preparation draft' }).click()
  await expect(page.getByRole('alert')).toContainText('duplicate trades')
  expect(body).toMatchObject({
    taxYear: 2026,
    reports: [{ portfolioId: pid, reportId: rid }],
    priorLossClaims: [{ originYear: 2025 }],
  })
  await page.goto('/annual-summaries/new?year=2027')
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByLabel('Choose a portfolio')).toHaveCount(0)
})
test('selection survives paging and failed saves, and editing a declaration requires renewed confirmations', async ({
  page,
}) => {
  const second = '00000000-0000-4000-8000-000000000020'
  await page.route('**/api/portfolios/' + pid + '/tax-reports?*', (r) => {
    const n = Number(new URL(r.request().url()).searchParams.get('page'))
    return r.fulfill({
      json: list(n === 1 ? [draft] : [{ ...draft, id: second }], n, 21),
    })
  })
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'summary-csrf' } }),
  )
  let attempts = 0
  await page.route('**/api/annual-summaries', (r) => {
    attempts++
    const body = r.request().postDataJSON()
    expect(r.request().headers()['x-csrf-token']).toBe('summary-csrf')
    expect(body.reports).toEqual([
      { portfolioId: pid, reportId: second, brokerAccountReference: null },
    ])
    expect(body.externalInvestments[0].profitUah).toBe('0.000000000001')
    return r.fulfill({
      status: 409,
      json: { code: 'KnownOverlap', title: 'Review inputs' },
    })
  })
  await page.goto('/annual-summaries/new')
  await page.getByLabel('Choose a portfolio').selectOption(pid)
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await page.getByRole('radio', { name: new RegExp(second) }).check()
  await page.getByRole('button', { name: 'Previous page', exact: true }).click()
  await expect(page.getByRole('link', { name: second })).toBeVisible()
  await page.getByLabel('Outside investment coverage').selectOption('Provided')
  await page.getByLabel('Unique statement reference').fill('Entry A')
  await page.getByLabel('Activity covered').fill('External')
  await page.getByLabel('Description', { exact: true }).fill('A sale')
  await page.getByLabel('Supporting document reference').fill('Page 2')
  const amount = page.getByLabel('Signed gain or loss (UAH)')
  await amount.fill('1')
  const review = page.getByLabel(/I reviewed the selected/),
    overlap = page.getByLabel(/I checked the selected/)
  await review.check()
  await overlap.check()
  await amount.fill('0.000000000001')
  await expect(review).not.toBeChecked()
  await expect(overlap).not.toBeChecked()
  await page.getByRole('button', { name: 'Save preparation draft' }).click()
  expect(attempts).toBe(0)
  await review.check()
  await overlap.check()
  await page.getByRole('button', { name: 'Save preparation draft' }).click()
  await expect(page.getByRole('alert')).toContainText('duplicate trades')
  await expect(amount).toHaveValue('0.000000000001')
})
