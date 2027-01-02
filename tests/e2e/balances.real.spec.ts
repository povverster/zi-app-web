import { expect, test } from '@playwright/test'
import { createAccount, signIn } from '../real-api/accounts'
import { post, switchTo } from '../real-api/portfolio-fixture'
import { exportedAt, tradeRows } from '../real-api/broker-workbook'

test('balance records use the imported deposits and follow every change', async ({
  page,
}) => {
  test.slow()
  await signIn(page)
  const email = await createAccount(page)
  await switchTo(page, email)
  const { data } = await post(page, '/portfolios', {
    name: 'Balance acceptance',
    baseCurrencyCode: 'USD',
  })
  const base = '/portfolios/' + data.id
  const difference = page.locator('.perf-metrics dd').last()
  const row = (name: string) => page.getByRole('row', { name })
  async function add(date: string, balance: string, level: string) {
    await page.getByLabel('Date', { exact: true }).fill(date)
    await page.getByLabel('Account balance (USD)').fill(balance)
    await page.getByLabel('S&P 500 level').fill(level)
    await page.getByRole('button', { name: 'Save record' }).click()
  }

  await page.goto(base + '/performance')
  await page.getByRole('link', { name: 'Record your balance' }).click()
  await add('2025-06-01', '1000', '5000')
  await expect(page.getByText('Record saved.')).toBeVisible()
  await expect(page.getByText(/^Add one more record/)).toBeVisible()
  await add('2025-07-01', '1600', '5500')
  await expect(difference).toHaveText('+500.00 USD')
  await expect(page.getByText(/does not know your deposits yet/)).toBeVisible()
  await add('2025-07-01', '1', '5500')
  await expect(page.getByRole('alert')).toHaveText(/already has a record/)

  const file = (name: string, buffer: Buffer) => ({
    name,
    mimeType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer,
  })
  const link = page.getByRole('link', {
    name: 'Import deposits and dividends from Freedom24',
  })
  async function check(created: string | null) {
    await link.click()
    // 561 deposited less a fee of 11, on the day of the second record.
    await page.getByLabel('Cash flow file (.xlsx)').setInputFiles(
      file(
        'cash_flow.xlsx',
        exportedAt(
          created,
          { number: 1, direction: 'Card payment', amount: 561 },
          {
            number: 2,
            direction: 'Other fees',
            amount: -11,
            comment: 'amount for calculating the commission 561',
          },
        ),
      ),
    )
    await page.getByLabel('Trades file (.xlsx)').setInputFiles(
      file(
        'Trades.xlsx',
        tradeRows({
          number: 90,
          ticker: 'OTHER.US',
          side: 'Buy',
          quantity: 1,
          price: 10,
          fee: 1,
        }),
      ),
    )
    await page.getByRole('button', { name: 'Check files' }).click()
  }
  await check(null)
  await page.getByRole('button', { name: 'Import operations: 1' }).click()
  await expect(
    page.getByText('Added: 1. Updated: 0. Deleted: 0.'),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Back to the portfolio' }).click()
  // 1000 grew by 10% to 1100, and the deposit of 550 was added.
  await expect(difference).toHaveText('-50.00 USD')
  await expect(page.getByText(/does not know your deposits yet/)).toHaveCount(0)
  await add('2025-08-01', '1700', '5500')
  const known = page.getByText(/Deposits are known through/)
  await expect(known).toContainText('Jul 1, 2025')
  await expect(difference).toHaveText('+50.00 USD')

  // A newer file without new operations shows that nothing is missing.
  await check('2025-08-02T10:00:00Z')
  await expect(
    page.getByText(/marked as complete through Aug 1, 2025/),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Mark as complete' }).click()
  await expect(
    page.getByText('Added: 0. Updated: 0. Deleted: 0.'),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Back to the portfolio' }).click()
  await expect(difference).toHaveText('+50.00 USD')
  await expect(known).toHaveCount(0)

  // July starts again with its own first balance, and the index did not change.
  const choose = async (...names: string[]) => {
    for (const name of names)
      await page.getByRole('button', { name, exact: true }).click()
  }
  await choose('Period All time', 'Month', 'July 2025')
  await expect(page.getByText('Jul 1, 2025 – Aug 1, 2025')).toBeVisible()
  await expect(difference).toHaveText('+100.00 USD')
  await page.reload()
  await expect(difference).toHaveText('+100.00 USD')
  await choose('Period July 2025', 'All time')
  await expect(difference).toHaveText('+50.00 USD')

  await page.getByRole('link', { name: 'All records and details' }).click()
  await expect(row('Gain as a share of the total paid in')).toHaveText(
    /9\.68%6\.45%$/,
  )
  await page.getByRole('tab', { name: 'Records: 3' }).click()
  await page
    .getByRole('button', { name: 'Change the record of Aug 1, 2025' })
    .click()
  await page.getByLabel('Account balance (USD)').fill('1600')
  await page.getByRole('button', { name: 'Save record' }).click()
  await page.getByRole('tab', { name: 'Your result' }).click()
  await expect(difference).toHaveText('-50.00 USD')
  await page.getByRole('tab', { name: 'Records: 3' }).click()
  await page
    .getByRole('button', { name: 'Change the record of Jun 1, 2025' })
    .click()
  await page.getByRole('button', { name: 'Delete record' }).click()
  await page.getByLabel('Type “delete record” to confirm').fill('delete record')
  await page.getByRole('button', { name: 'Delete record' }).click()
  await expect(page.getByText('Record deleted.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Records: 2' })).toBeVisible()
  await expect(difference).toHaveText('0.00 USD')
})
