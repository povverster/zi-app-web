import AxeBuilder from '@axe-core/playwright'
import { resources } from '../../src/i18n/resources'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { signIn, createAccount, followNavigation } from '../real-api/accounts'
import { switchTo } from '../real-api/portfolio-fixture'

// Only the disposable harness supplies reference data (catalog instrument and two rates).
// All account, ledger and report writes here go through the visible UI.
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
  await page
    .getByLabel('Broker timestamp', { exact: true })
    .fill(date + 'T11:00:00+02:00')
  await page.getByLabel('Quantity', { exact: true }).fill(buy ? '3' : '1')
  await page.getByLabel('Unit price (USD)').fill(price)
  await page.getByLabel('Fee (USD)', { exact: true }).fill(buy ? '3' : '1')
  await fits(page)
  await button(page, 'Save trade').click()
  await expect(page.getByText('Rate pending', { exact: true })).toBeVisible()
  await button(page, 'Resolve rate for broker date').click()
  await expect(page.getByText('Rate resolved', { exact: true })).toBeFocused()
  await expect(
    page.getByText(buy ? /1 USD = 40(\.0+)? UAH/ : /1 USD = 41(\.0+)? UAH/),
  ).toBeVisible()
  await fits(page)
}
async function download(page: Page, format: 'JSON' | 'CSV') {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    button(page, 'Download ' + format).click(),
  ])
  expect(file.suggestedFilename()).toContain('2025-')
  return readFile(await file.path(), 'utf8')
}

for (const scenario of [
  {
    name: 'desktop gain',
    width: 1440,
    price: '120',
    usd: '18',
    uah: '839',
    income: '151.02',
    levy: '41.95',
    tax: '192.97',
  },
  {
    name: 'narrow mobile loss',
    width: 320,
    price: '90',
    usd: '-12',
    uah: '-391',
    income: '0.00',
    levy: '0.00',
    tax: '0.00',
  },
]) {
  test.describe(scenario.name, () => {
    test.use({
      viewport: { width: scenario.width, height: 800 },
      isMobile: scenario.width === 320,
      hasTouch: scenario.width === 320,
    })
    test('admin provisions an investor who records trades, resolves rates and exports saved 2025 reports', async ({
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
      await link(page, 'Reports').click()
      await page.getByLabel('Report year').selectOption('2025')
      await button(page, 'Save a new draft').click()
      const result = page
        .getByRole('table', { name: 'Realized result for the report year' })
        .getByRole('row', { name: /Net realized gain or loss/ })
      await expect(result.getByRole('cell')).toHaveText([
        scenario.usd + '.00',
        scenario.uah + '.00',
      ])
      await fits(page)
      await button(page, 'Calculate tax from this draft').click()
      await expect(
        page.getByRole('heading', { name: 'Tax reports', exact: true }),
      ).toBeFocused()
      await link(page, 'Manage rates for 2025').click()
      await page
        .getByLabel('Investment income tax (%)', { exact: true })
        .fill('18')
      await page.getByLabel('Military levy (%)', { exact: true }).fill('5')
      await page
        .getByLabel('Dividend income tax (%)', { exact: true })
        .fill('9')
      await button(page, 'Save rates for this year').click()
      await expect(
        page.getByRole('status').filter({ hasText: 'Rates saved for 2025.' }),
      ).toBeFocused()
      await link(page, 'Open source portfolio draft').click()
      await button(page, 'Calculate tax from this draft').click()
      await page.getByLabel('Rate revision for 2025').selectOption({ index: 1 })
      await button(page, 'Save tax report').click()
      const total = page
        .getByRole('row', { name: /Total tax payable/ })
        .getByRole('cell')
      await expect(total).toHaveText(scenario.tax)
      await page.reload()
      await expect(total).toHaveText(scenario.tax)
      await fits(page)
      for (const locale of ['uk', 'ru', 'en'] as const) {
        await page.locator('#language').selectOption(locale)
        const t = resources[locale].translation
        const table = page.getByRole('table', { name: t['tx.totals'] })
        const amount = (key: string) =>
          table
            .getByRole('rowheader', { name: key, exact: true })
            .locator('..')
            .getByRole('cell')
        await expect(amount(t['tx.totalTaxUah'])).toHaveText(
          locale === 'en' ? scenario.tax : scenario.tax.replace('.', ','),
        )
        if (scenario.tax === '0.00')
          await expect(amount(t['tx.lossUah'])).toHaveText(
            scenario.uah + (locale === 'en' ? '.00' : ',00'),
          )
        await fits(page)
        await checkAccessibility(page)
      }
      const report = JSON.parse(await download(page, 'JSON'))
      expect(report.amounts).toMatchObject({
        netProfitUah: scenario.uah,
        investmentTaxUah: scenario.income,
        militaryTaxUah: scenario.levy,
        totalTaxUah: scenario.tax,
      })
      if (scenario.tax === '0.00')
        expect(report.amounts.lossUah).toBe(scenario.uah)
      const csv = await download(page, 'CSV')
      expect(csv).toContain('"InvestmentTaxUah","MilitaryTaxUah","TotalTaxUah"')
      expect(csv).toContain(
        [scenario.income, scenario.levy, scenario.tax]
          .map((value) => '"' + value + '"')
          .join(','),
      )
      await followNavigation(page, 'Annual preparation summary')
      await link(page, 'Prepare a summary').click()
      await page.getByLabel('Report year').selectOption('2025')
      await page.getByLabel('Choose a portfolio').selectOption({ label: name })
      await page.getByRole('radio').check()
      await page.getByLabel('Outside investment coverage').selectOption('None')
      await page.getByLabel('Prior-loss coverage').selectOption('None')
      await page.getByLabel(/I reviewed the selected portfolios/).check()
      await page.getByLabel(/I checked the selected drafts/).check()
      await fits(page)
      await button(page, 'Save preparation draft').click()
      await expect(
        page.getByRole('heading', { name: '2025 preparation draft' }),
      ).toBeVisible()
      await fits(page)
      await checkAccessibility(page)
      const summary = JSON.parse(await download(page, 'JSON'))
      expect(summary.selectedReportsSubtotal.profitUah).toBe(scenario.uah)
      expect(summary.inputs.reports).toHaveLength(1)
      expect(summary.inputs.reports[0].reportId).toBe(report.sourceReport.id)
      await button(page, 'Sign out').click()
      await expect(page).toHaveURL('/login')
    })
  })
}
