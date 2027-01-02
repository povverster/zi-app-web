import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resources } from '../../src/i18n/resources'
import { testAccount } from '../../src/test/accounts'
import { readWorkbook } from '../../src/test/read-workbook'
import {
  complete,
  growth,
  income,
  lossReport,
  report,
} from '../../src/test/tax-report'
import { expectAlternatingRows } from './rows'

const portfolio = {
  id: growth.id,
  name: 'Invented portfolio with a rather long name',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
// Longer amounts than usual, and enough rows for a second page.
const sale = growth.saleRows[0]!
const longAsset = {
  symbol: 'LONGNAME',
  name: 'Invented fund with an unusually long and detailed name',
  amounts: {
    proceedsUah: '12345678.90',
    costUah: '12222222.80',
    profitUah: '123456.10',
  },
}
const longDividends = {
  beforeTaxUsd: '12345.67',
  beforeTaxUah: '512345.305',
  withheldUsd: '1851.85',
}
const long = {
  ...report,
  assetDividends: [
    {
      year: 2025,
      assets: [
        { ...longAsset, amounts: longDividends },
        ...report.assetDividends[0]!.assets,
      ],
      total: longDividends,
    },
  ],
  assetSales: [
    {
      year: 2025,
      assets: [report.assetSales[0]!.assets[0], longAsset],
      total: longAsset.amounts,
    },
  ],
  sales: { ...report.sales, costUah: '12345678.123456' },
  portfolios: [
    {
      ...growth,
      name: portfolio.name,
      // A few missing days are only a quiet line.
      dividendsThrough: '2025-12-20',
      saleRows: Array.from({ length: 24 }, (_, i) => ({
        ...sale,
        saleTradeId: sale.saleTradeId.slice(0, -2) + String(10 + i),
        symbol: i % 2 ? 'LONGNAME' : 'AB',
        quantity: i % 2 ? '0.12345678' : '1234.5',
        amounts: { ...sale.amounts, proceedsUah: '1234567.891' },
      })),
    },
    income,
  ],
}
const missing = {
  ...complete(null),
  missingRates: [
    {
      portfolioId: growth.id,
      portfolioName: portfolio.name,
      isArchived: false,
      trades: 12,
      dividends: 3,
    },
    {
      portfolioId: income.id,
      portfolioName: income.name,
      isArchived: true,
      trades: 4,
      dividends: 0,
    },
  ],
}

test('the tax report fits every language and screen and stays accessible', async ({
  page,
}, info) => {
  test.slow()
  page.setDefaultTimeout(10_000)
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  await page.clock.setFixedTime(new Date('2026-02-10T12:00:00Z'))
  let answer: unknown
  const requests: string[] = []
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/portfolios/' + portfolio.id, (r) =>
    r.fulfill({ json: portfolio }),
  )
  await page.route('**/exchange-rates/pending', (r) =>
    r.fulfill({ json: { pending: 12 } }),
  )
  await page.route('**/api/tax-report/years', (r) =>
    r.fulfill({ json: [2026, 2025, 2024] }),
  )
  await page.route('**/api/tax-report?*', (r) => {
    requests.push(new URL(r.request().url()).search)
    return r.fulfill({ json: answer })
  })
  async function verify(name: string) {
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
          .analyze()
      ).violations,
    ).toEqual([])
    await page.screenshot({
      path: info.outputPath(name + '.png'),
      fullPage: true,
    })
  }
  for (const language of ['en', 'uk', 'ru'] as const) {
    const t = resources[language].translation
    const inYear = t['rp.forYear'].replace('{{year}}', '2025')
    await page.goto('/tax-report')
    await page.locator('#language').selectOption(language)
    await expect(page).toHaveTitle(t['rp.all'] + ' · ZiApp')
    const generate = page.getByRole('button', { name: t['rp.generate'] })

    answer = missing
    await generate.click()
    await expect(
      page.getByRole('heading', { name: t['rp.missing'] }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: t['nr.start'] }),
    ).toBeVisible()
    await verify(language + '-missing')

    answer = { ...complete(null), yearsWithoutTaxRates: [2024, 2025] }
    await generate.click()
    await expect(
      page.getByRole('link', {
        name: t['rp.enterRates'].replace('{{year}}', '2025'),
      }),
    ).toBeVisible()

    answer = complete(long)
    await generate.click()
    await expect(page.getByRole('heading', { name: inYear })).toBeFocused()
    await verify(language + '-all')
    const tab = (
      key:
        | 'rp.byAsset'
        | 'rp.saleCount'
        | 'rp.dividendsByAsset'
        | 'rp.dividendCount',
      n = 0,
    ) =>
      page
        .getByRole('tab', { name: t[key].replace('{{total}}', String(n)) })
        .click()
    await tab('rp.byAsset')
    const longRow = page
      .getByRole('table')
      .getByRole('row', { name: /LONGNAME/ })
    await expect(longRow).toBeVisible()
    await verify(language + '-assets')
    await tab('rp.dividendsByAsset')
    await expect(longRow).toContainText(/512.345[.,]3/)
    await expectAlternatingRows(page.locator('.asset-table tbody tr'))
    await verify(language + '-dividend-assets')
    await tab('rp.dividendCount', 4)
    await verify(language + '-dividends')
    await tab('rp.saleCount', 25)
    await verify(language + '-sales')
    const sales = page.getByRole('heading', {
      name:
        portfolio.name + ' · ' + t['rp.saleCount'].replace('{{total}}', '24'),
    })
    const panel = page.getByRole('tabpanel').locator('section').filter({
      has: sales,
    })
    await expect(panel.locator('tbody')).toHaveCount(20)
    // A sale has a line for each currency. Both count as one row.
    for (const line of ['first-child', 'last-child'])
      await expectAlternatingRows(panel.locator('tbody tr:' + line))
    await panel.getByRole('button', { name: t['pf.next'] }).click()
    await expect(panel.locator('tbody')).toHaveCount(4)

    answer = complete(lossReport)
    await page.goto('/portfolios/' + portfolio.id + '/tax-report')
    await page
      .getByRole('combobox', { name: t['rp.period'], exact: true })
      .selectOption('quarter')
    await page.getByLabel(t['rp.year']).selectOption('2026')
    await page
      .getByRole('combobox', { name: t['rp.quarter'], exact: true })
      .selectOption({ index: 0 })
    await generate.click()
    await expect(page.getByText(t['rp.unfinished'])).toBeVisible()
    await verify(language + '-quarter')
    expect(requests.at(-1)).toBe(
      '?from=2026-01-01&to=2026-03-31&portfolioId=' + portfolio.id,
    )
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: t['rp.download'] }).click(),
    ])
    expect(file.suggestedFilename()).toBe(
      t['rp.title'] + ' 2026-01-01 - 2026-03-31 ' + portfolio.name + '.xlsx',
    )
    const sheets = readWorkbook(await readFile(await file.path()))
    expect(Object.keys(sheets)).toEqual([
      t['rp.summary'],
      t['rp.byAsset'],
      t['rp.sales'],
      t['rp.dividendsByAsset'],
      t['rp.dividends'],
    ])
    expect(sheets[t['rp.sales']]).toHaveLength(3)
  }
})
