// Temporary, see src/pages/balance-import.tsx.
import { expect, test } from '@playwright/test'
import { createAccount, signIn } from '../real-api/accounts'
import { workbook } from '../real-api/broker-workbook'
import { post, switchTo } from '../real-api/portfolio-fixture'

test('old balance records are added once from an Excel file', async ({
  page,
}) => {
  await signIn(page)
  const email = await createAccount(page)
  await switchTo(page, email)
  const { data } = await post(page, '/portfolios', {
    name: 'Old records',
    baseCurrencyCode: 'USD',
  })
  const base = '/portfolios/' + data.id
  async function choose() {
    await page.goto(base)
    await page
      .getByRole('link', { name: 'Import old records from Excel' })
      .click()
    await page.getByLabel('Excel file (.xlsx)').setInputFiles({
      name: 'balances.xlsx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: workbook([
        ['Date', 'Deposit', 'Balance', 'S&P500'],
        ['2025-01-01 10:00:00', '0', '1000', '5000'],
        ['2025-02-01 10:00:00', '0', '1', '5400'],
        ['2025-02-01 18:00:00', '0', '1200.4999999999998', '5500'],
      ]),
    })
  }
  await choose()
  await page.getByRole('button', { name: 'Add records: 2' }).click()
  await expect(page.getByText('Records added: 2.')).toBeVisible()
  await page.getByRole('link', { name: 'Back to the portfolio' }).click()
  // 1000 grew by 10% in the index, and the portfolio grew by 200.50.
  await expect(page.locator('.perf-metrics dd')).toHaveText([
    '1,200.50 USD',
    '1,100.00 USD',
    '+100.50 USD',
  ])
  await choose()
  await expect(
    page.getByText('New records: 0. Already in ZiApp: 2.'),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: /^Add records/ })).toHaveCount(
    0,
  )
})
