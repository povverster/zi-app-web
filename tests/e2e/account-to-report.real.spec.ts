import AxeBuilder from '@axe-core/playwright'
import { resources } from '../../src/i18n/resources'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { readWorkbook } from '../../src/test/read-workbook'
import {
  signIn,
  createAccount,
  expectRestricted,
  followNavigation,
} from '../real-api/accounts'
import { cashRows, tradeRows } from '../real-api/broker-workbook'
import { post, switchTo } from '../real-api/portfolio-fixture'

// Only the disposable harness supplies reference data (catalog instrument and three rates).
// All account, trade, dividend and tax rate writes of the first tests go through the visible UI.
function link(page: Page, name: string) {
  return page.getByRole('link', { name, exact: true })
}
function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}
async function fits(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width, new URL(page.url()).pathname).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  )
}
async function checkAccessibility(page: Page) {
  const scan = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(scan.violations).toEqual([])
}
async function trade(page: Page, side: 'Buy' | 'Sell', price: string) {
  await link(page, 'Record a trade').click()
  await page.getByLabel('Symbol or name').fill('ZPERF')
  await button(page, 'Search').click()
  await page.getByRole('button', { name: /ZPERF/ }).click()
  await expect(button(page, 'Change instrument')).toBeVisible()
  await expect(page.getByLabel('Trade side')).toBeFocused()
  await page.getByLabel('Trade side').selectOption(side)
  const buy = side === 'Buy'
  const date = buy ? '2025-01-01' : '2025-01-03'
  // 11:00 in Kyiv, the time zone the form starts with.
  await page.getByLabel('Date', { exact: true }).fill(date)
  await page.getByLabel('Time', { exact: true }).fill('11:00')
  await page.getByLabel('Quantity', { exact: true }).fill(buy ? '3' : '1')
  await page.getByLabel('Unit price (USD)').fill(price)
  await page.getByLabel('Fee (USD)', { exact: true }).fill(buy ? '3' : '1')
  await fits(page)
  await button(page, 'Save trade').click()
  await expect(page.getByText('Rate pending', { exact: true })).toBeVisible()
  // The sale gets its rate later, on the report page.
  if (buy) {
    await button(page, 'Resolve rate for broker date').click()
    await expect(page.getByText('Rate resolved', { exact: true })).toBeFocused()
    await expect(page.getByText(/1 USD = 40(\.0+)? UAH/)).toBeVisible()
  }
  await fits(page)
}
const workbook = (name: string, buffer: Buffer) => ({
  name,
  mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  buffer,
})
// 10 USD before tax on 2025-07-02, when the rate is 42.
async function importDividend(page: Page) {
  const comment =
    'security (Synthetic comparison (ZPERF.US)), record date 2025-07-01. Per security 5 USD.'
  await page.getByRole('tab', { name: 'Import and settings' }).click()
  await link(page, 'Import deposits and dividends').click()
  await page.getByLabel('Cash flow file (.xlsx)').setInputFiles(
    workbook(
      'cash_flow.xlsx',
      cashRows(
        { number: 1, direction: 'Card payment', amount: 500, day: -185 },
        {
          number: 2,
          direction: 'Dividends',
          amount: 10,
          day: 1,
          comment: 'Dividends on ' + comment,
        },
        {
          number: 3,
          direction: 'Taxes',
          amount: -1.5,
          day: 1,
          comment: 'Corporate action tax on ' + comment,
        },
      ),
    ),
  )
  await page
    .getByLabel('Trades file (.xlsx)')
    .setInputFiles(
      workbook('Trades.xlsx', tradeRows({ number: 90, ticker: 'ZPERF.US' })),
    )
  await button(page, 'Check files').click()
  await button(page, 'Import operations: 2').click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Added: 2.' }),
  ).toBeVisible()
}
async function saveRates(
  page: Page,
  income: string,
  levy: string,
  dividend: string,
) {
  const field = (name: string) => page.getByLabel(name, { exact: true })
  await field('Investment income tax (%)').fill(income)
  await field('Military levy (%)').fill(levy)
  await field('Dividend income tax (%)').fill(dividend)
  await button(page, 'Save rates for this year').click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Rates saved for 2025.' }),
  ).toBeFocused()
}
const generate = (page: Page) => button(page, 'Generate tax report').click()
/** The report opens with last year, which changes with the calendar. */
async function generate2025(page: Page) {
  // Tax settings has a year too, so wait for the right page.
  await expect(button(page, 'Generate tax report')).toBeVisible()
  await page.getByLabel('Report year').selectOption('2025')
  await generate(page)
}
const metrics = (page: Page) => page.locator('.perf-metrics dd')
const cells = (page: Page, table: string, row: string) =>
  page
    .getByRole('table', { name: table })
    .getByRole('row', { name: new RegExp('^' + row) })
    .getByRole('cell')

for (const scenario of [
  {
    name: 'desktop gain',
    width: 1440,
    price: '120',
    usd: 18,
    uah: 839,
    byAsset: ['4,920.00', '4,081.00', '839.00'],
    sales: ['839.00', '839.00', '151.0218%', '41.955%', '192.97'],
    total: 251.77,
    firstQuarter: '192.97',
    // 839 and 420 at 10% and 8%, and 1% of both.
    otherRates: '130.09',
  },
  {
    name: 'narrow mobile loss',
    width: 320,
    price: '90',
    usd: -12,
    uah: -391,
    byAsset: ['3,690.00', '4,081.00', '-391.00'],
    sales: ['-391.00', '0.00', '0.0018%', '0.005%', '0.00'],
    total: 58.8,
    firstQuarter: '0.00',
    otherRates: '37.80',
  },
]) {
  test.describe(scenario.name, () => {
    test.use({
      viewport: { width: scenario.width, height: 800 },
      isMobile: scenario.width === 320,
      hasTouch: scenario.width === 320,
    })
    test('an investor records trades and a dividend and generates the 2025 tax report', async ({
      page,
    }) => {
      test.slow()
      page.setDefaultTimeout(10000)
      await signIn(page)
      const investor = await createAccount(page)
      await expect(
        page.getByRole('status').filter({ hasText: 'Account created' }),
      ).toBeFocused()
      await switchTo(page, investor)
      await link(page, 'Open portfolios').click()
      await link(page, 'Create portfolio').click()
      const name = 'Investor portfolio'
      await page.getByLabel('Portfolio name').fill(name)
      await button(page, 'Create portfolio').click()
      await link(page, 'Trade history').click()
      await trade(page, 'Buy', '100')
      await link(page, 'All trades').click()
      await trade(page, 'Sell', scenario.price)
      await link(page, name).click()
      await importDividend(page)
      await link(page, 'Back to the portfolio').click()
      await link(page, 'Tax report').click()

      // First the missing NBU rate, then the missing tax rates.
      await generate2025(page)
      await expect(
        page.getByText('Without a rate: trades 1, dividends 0.'),
      ).toBeVisible()
      await fits(page)
      await button(page, 'Get NBU rates for all trades').click()
      await link(page, 'Enter tax rates for 2025').click()
      await saveRates(page, '18', '5', '9')
      await page.goBack()
      await generate2025(page)

      const money = (value: number) => value.toFixed(2) + ' UAH'
      await expect(metrics(page)).toHaveText([
        money(scenario.uah),
        money(420),
        money(scenario.total),
      ])
      await expect(cells(page, 'Tax for 2025', 'Sales')).toHaveText(
        scenario.sales,
      )
      await expect(cells(page, 'Tax for 2025', 'Dividends')).toHaveText([
        '420.00',
        '420.00',
        '37.809%',
        '21.005%',
        '58.80',
      ])
      // 120 or 90 × 41, and 100 × 40 with both fees of 1 USD.
      await page.getByRole('tab', { name: 'Sales by asset' }).click()
      await expect(
        page
          .getByRole('table', { name: 'Sales by asset in 2025' })
          .getByRole('row', { name: /^Total/ })
          .getByRole('cell'),
      ).toHaveText(['', ...scenario.byAsset])
      // The dividend of 8.50 USD and the withheld 1.50 USD, at 42.
      await page.getByRole('tab', { name: 'Dividends by asset' }).click()
      await expect(
        page
          .getByRole('table', { name: 'Dividends by asset in 2025' })
          .getByRole('row', { name: /^Total/ })
          .getByRole('cell'),
      ).toHaveText(['', '10.00', '420.00', '1.50'])
      await page.getByRole('tab', { name: 'Summary' }).click()
      await expect(page.getByText(/reduces the profit from sales/)).toHaveCount(
        scenario.uah < 0 ? 1 : 0,
      )
      await fits(page)
      for (const locale of ['uk', 'ru', 'en'] as const) {
        await page.locator('#language').selectOption(locale)
        const t = resources[locale].translation
        await expect(
          page.getByRole('heading', {
            name: t['rp.forYear'].replace('{{year}}', '2025'),
          }),
        ).toBeVisible()
        await expect(metrics(page).last()).toHaveText(
          locale === 'en'
            ? money(scenario.total)
            : money(scenario.total).replace('.', ','),
        )
        await fits(page)
        await checkAccessibility(page)
      }
      const [file] = await Promise.all([
        page.waitForEvent('download'),
        button(page, 'Download Excel file').click(),
      ])
      expect(file.suggestedFilename()).toBe('Tax report 2025 ' + name + '.xlsx')
      const sheets = readWorkbook(await readFile(await file.path()))
      const totalRow = (sheet: string) => Object.values(sheets[sheet]!.at(-1)!)
      expect(
        sheets['Summary']!.find((row) => row.A === 'Total tax to pay')!.J,
      ).toBe(scenario.total)
      expect(totalRow('Sales').slice(-2)).toEqual([scenario.usd, scenario.uah])
      expect(totalRow('Dividends')).toEqual(['Total', 10, 420, 1.5])
      expect(totalRow('Dividends by asset')).toEqual([
        'Total 2025',
        10,
        420,
        1.5,
      ])

      // The sale was in January and the dividend in July.
      const period = page.getByRole('combobox', { name: 'Period', exact: true })
      await period.selectOption('quarter')
      await page.getByLabel('Report year').selectOption('2025')
      await page
        .getByRole('combobox', { name: 'Quarter', exact: true })
        .selectOption('1')
      await generate(page)
      await expect(metrics(page)).toHaveText([
        money(scenario.uah),
        '0.00 UAH',
        scenario.firstQuarter + ' UAH',
      ])
      await expect(page.getByText(/is an estimate/)).toBeVisible()
      await period.selectOption('dates')
      await page.getByLabel('First day').fill('2025-01-04')
      await page.getByLabel('Last day').fill('2025-07-02')
      await generate(page)
      await expect(metrics(page)).toHaveText([
        '0.00 UAH',
        '420.00 UAH',
        '58.80 UAH',
      ])
      await fits(page)

      // All portfolios, also archived ones. Nothing is saved, so new rates apply at once.
      await followNavigation(page, 'Tax settings')
      await page.getByLabel('Report year').selectOption('2025')
      await expect(page.getByLabel('Investment income tax (%)')).toHaveValue(
        '18',
      )
      await saveRates(page, '10', '1', '8')
      await followNavigation(page, 'Tax report for all portfolios')
      await generate2025(page)
      await expect(metrics(page).last()).toHaveText(
        scenario.otherRates + ' UAH',
      )
      await page.getByRole('tab', { name: 'Sales: 1' }).click()
      await expect(
        page.getByRole('heading', { name: name + ' · Sales: 1' }),
      ).toBeVisible()
      await fits(page)
      await button(page, 'Sign out').click()
      await expect(page).toHaveURL('/login')
    })
  })
}

test('the report for all portfolios adds them up and stays private', async ({
  page,
}) => {
  await signIn(page)
  const first = await createAccount(page)
  const second = await createAccount(page)
  await switchTo(page, first)
  const ids: string[] = []
  // The rates are 40 for the purchases and 41 for the sales.
  for (const [name, price] of [
    ['Invented gain', '150'],
    ['Invented loss', '80'],
  ]) {
    const portfolio = await post(page, '/portfolios', { name })
    expect(portfolio.status).toBe(201)
    ids.push(portfolio.data.id)
    const base = '/portfolios/' + portfolio.data.id
    for (const [side, day, unitPriceUsd] of [
      ['Buy', '01', '100'],
      ['Sell', '03', price],
    ]) {
      const saved = await post(page, base + '/trades', {
        instrumentId: '01900000-0000-7000-8000-000000000001',
        side,
        executedAt: `2025-01-${day}T11:00:00+02:00`,
        quantity: '1',
        unitPriceUsd,
        feeUsd: '0',
      })
      expect(saved.status).toBe(201)
    }
  }
  expect(
    (
      await post(page, '/tax-settings/2025', {
        investmentIncomePercent: '18',
        militaryPercent: '5',
        dividendIncomePercent: '9',
      })
    ).status,
  ).toBe(201)
  await page.goto('/tax-report')
  await generate2025(page)
  const start = page.getByRole('button', {
    name: 'Get NBU rates for all trades',
  })
  await expect(start).toHaveCount(2)
  await start.first().click()
  await expect(start).toHaveCount(1)
  await start.click()
  // 150 * 41 - 100 * 40 = 2150 and 80 * 41 - 100 * 40 = -720.
  await expect(metrics(page)).toHaveText([
    '1,430.00 UAH',
    '0.00 UAH',
    '328.90 UAH',
  ])
  const totals = page.getByRole('table', { name: 'Totals' })
  await expect(totals.getByRole('row', { name: /^UAH/ })).toHaveText([
    /2,150\.00/,
    /-720\.00/,
    /1,430\.00/,
  ])
  // Both portfolios sold the same asset, so the tax return has one line for it.
  await page.getByRole('tab', { name: 'Sales by asset' }).click()
  const byAsset = page.getByRole('table', { name: 'Sales by asset in 2025' })
  await expect(byAsset.getByRole('row')).toHaveText([
    /^Symbol/,
    /9,430\.008,000\.001,430\.00$/,
    /^Total9,430\.008,000\.001,430\.00$/,
  ])
  const loss = '/portfolios/' + ids[1] + '/tax-report'
  expect((await post(page, '/portfolios/' + ids[1] + '/archive')).status).toBe(
    200,
  )
  await generate2025(page)
  // The next report opens on the same tab.
  await expect(byAsset).toBeVisible()
  await page.getByRole('tab', { name: 'Summary' }).click()
  await expect(metrics(page).last()).toHaveText('328.90 UAH')
  await page.goto(loss)
  await generate2025(page)
  await expect(metrics(page)).toHaveText([
    '-720.00 UAH',
    '0.00 UAH',
    '0.00 UAH',
  ])

  const ask = (query: string) =>
    page.evaluate(async (path) => {
      const response = await fetch(path)
      return [response.status, await response.json().catch(() => null)]
    }, '/api/tax-report?from=2025-01-01&to=2025-12-31' + query)
  await switchTo(page, second)
  await page.goto(loss)
  await expect(page.getByRole('alert')).toBeVisible()
  expect((await ask('&portfolioId=' + ids[1]))[0]).toBe(404)
  const [status, own] = await ask('')
  expect([status, own.report.portfolios]).toEqual([200, []])
  await switchTo(page)
  await page.goto('/tax-report')
  await expectRestricted(page)
  expect((await ask(''))[0]).toBe(403)
})
