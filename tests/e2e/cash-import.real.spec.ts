import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createAccount, signIn } from '../real-api/accounts'
import { post, switchTo } from '../real-api/portfolio-fixture'
import { cashRows, tradeRows } from '../real-api/broker-workbook'

test('Freedom24 cash operations reach the cash statement once and can be replaced', async ({
  page,
}) => {
  test.slow()
  const symbol = 'C' + randomUUID().slice(0, 8).toUpperCase()
  await signIn(page)
  const email = await createAccount(page)
  const asset = await post(page, '/instruments', {
    symbol,
    name: 'Invented asset',
    type: 'Etf',
  })
  expect(asset.status).toBe(201)
  await switchTo(page, email)
  const { data } = await post(page, '/portfolios', {
    name: 'Cash acceptance',
    baseCurrencyCode: 'USD',
  })
  const base = '/portfolios/' + data.id
  // Two units for 10 USD each and a fee of 1 USD.
  const trade = await post(page, base + '/trades', {
    instrumentId: asset.data.id,
    side: 'Buy',
    quantity: '2',
    unitPriceUsd: '10',
    feeUsd: '1',
    executedAt: '2025-07-01T15:00:00Z',
  })
  expect(trade.status).toBe(201)
  const status = page.getByRole('status')
  const file = (name: string, buffer: Buffer) => ({
    name,
    mimeType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer,
  })
  async function check(...rows: Parameters<typeof cashRows>) {
    await page.goto(base)
    await page.getByRole('tab', { name: 'Import and settings' }).click()
    await page
      .getByRole('link', { name: 'Import deposits and dividends' })
      .click()
    await page
      .getByLabel('Cash flow file (.xlsx)')
      .setInputFiles(file('cash_flow.xlsx', cashRows(...rows)))
    await page.getByLabel('Trades file (.xlsx)').setInputFiles(
      file(
        'Trades.xlsx',
        tradeRows({
          number: 90,
          ticker: 'EUR/USD',
          side: 'Sell',
          quantity: 50,
          price: 1.1,
          fee: 0,
        }),
      ),
    )
    await page.getByRole('button', { name: 'Check files' }).click()
    await expect(status).toBeVisible()
  }
  const dividend = `security (Invented asset (${symbol}.US)), record date 2025-07-01. Per security 1 USD.`
  const operations = [
    { number: 1, direction: 'Card payment', amount: 100 },
    {
      number: 2,
      direction: 'Other fees',
      amount: -2,
      comment:
        'amount for calculating the commission 100  Commission is 2 (2%)',
    },
    {
      number: 3,
      direction: 'Bank transfer',
      amount: 50,
      currency: 'EUR',
      comment: 'FICTIONAL PERSON',
    },
    {
      number: 4,
      direction: 'Dividends',
      amount: 20,
      day: 1,
      comment: 'Dividends on ' + dividend,
    },
    {
      number: 5,
      direction: 'Taxes',
      amount: -3,
      day: 1,
      comment: 'Corporate action tax on ' + dividend,
    },
  ]

  await check({ number: 9, direction: 'Bank transfer', amount: -5 })
  await expect(status).toHaveText(
    'These files cannot be imported yet. Nothing was saved.',
  )
  await expect(page.getByText(/: Bank transfer \(−USD\)$/)).toBeVisible()

  await check(...operations)
  await expect(status).toHaveText('New operations: 3. Changed operations: 0.')
  // 98 and 55 deposited, 17 of dividends, 21 spent on the trade.
  await expect(page.getByText('Cash after the import: 149 USD')).toBeVisible()
  await expect(page.getByText('FICTIONAL')).toHaveCount(0)
  await page.getByRole('button', { name: 'Import operations: 3' }).click()
  await expect(status).toHaveText('Added: 3. Updated: 0. Deleted: 0.')
  await expect(page.getByText('Cash in the portfolio: 149 USD')).toBeVisible()

  // The next file refunds the tax. Everything else is already saved.
  const refund = { ...operations[4]!, number: 6, amount: 3, day: 40 }
  await check(...operations, refund)
  await expect(status).toHaveText('New operations: 1. Changed operations: 0.')
  await page.getByRole('button', { name: 'Import operations: 1' }).click()
  await expect(status).toHaveText('Added: 1. Updated: 0. Deleted: 0.')

  // 20 less a tax of 3, which was paid back 39 days later.
  await page.getByRole('link', { name: 'Back to the portfolio' }).click()
  await page.getByRole('link', { name: 'Dividends', exact: true }).click()
  // The test database has a rate of 42 for the day of the dividend.
  await expect(page.locator('.perf-metrics dd')).toHaveText([
    '20.00 USD',
    '840.00 UAH',
    '0.00 USD',
    '20.00 USD',
  ])
  await expect(page.getByRole('button', { name: /NBU rates/ })).toHaveCount(0)
  await page.getByRole('tab', { name: 'By asset' }).click()
  await expect(
    page.getByRole('region', { name: 'By asset' }).getByRole('row').last(),
  ).toHaveText(symbol + 'Invented asset20.00840.000.0020.00')
  await page.getByRole('tab', { name: 'Payments: 2' }).click()
  await expect(
    page.getByRole('region', { name: 'Payments: 2' }).getByRole('row'),
  ).toHaveText([
    /^Date/,
    new RegExp(symbol + ' · Tax refund0\\.00—0\\.00-3\\.003\\.00$'),
    new RegExp(symbol + '20\\.0042\\.0000840\\.003\\.0017\\.00$'),
  ])
  // The dividend and the refund are in different months. The oldest month is the last one.
  const period = page.getByRole('button', { name: /^Period / })
  await expect(period).toHaveAccessibleName('Period 2025')
  await period.click()
  await page.getByRole('button', { name: 'Month', exact: true }).click()
  await page
    .getByRole('group', { name: 'Period' })
    .getByRole('button')
    .last()
    .click()
  await expect(page.locator('.perf-metrics dd')).toHaveText([
    '20.00 USD',
    '840.00 UAH',
    '3.00 USD',
    '17.00 USD',
  ])
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Payments: 1' })).toBeVisible()
  await expect(period).toHaveAccessibleName(/^Period [A-Z][a-z]+ 2025$/)
  await page.getByRole('link', { name: 'Cash acceptance' }).click()

  // A movement entered by hand keeps the imported ones, and a replacement deletes it.
  await page.getByRole('tab', { name: 'Import and settings' }).click()
  await page
    .getByRole('link', { name: 'See or correct deposits and dividends' })
    .click()
  await page.getByText('Imported from Freedom24: 4').click()
  await expect(page.getByText(symbol + ' · Tax refund · 3 USD')).toBeVisible()
  await page.getByRole('button', { name: 'Add movement' }).click()
  const movement = page.getByRole('group', { name: 'Movement 1' })
  await movement.getByLabel('Type').selectOption('Withdrawal')
  await movement.getByLabel('Amount (USD)').fill('40')
  await movement.getByLabel('Date', { exact: true }).fill('2025-07-10')
  await movement.getByLabel('Time', { exact: true }).fill('13:00')
  await page.getByRole('button', { name: 'Save statement' }).click()
  await expect(page.getByText('Cash statement saved.')).toBeVisible()

  await check(...operations, refund)
  await expect(page.getByText('Cash after the import: 112 USD')).toBeVisible()
  const zone = page.getByRole('region', { name: 'Danger zone' })
  await expect(zone.getByText('Withdrawal · 40 USD')).toBeVisible()
  await zone.getByRole('button', { name: 'Replace everything' }).click()
  await zone
    .getByLabel('Type “Cash acceptance” to confirm')
    .fill('Cash acceptance')
  await zone.getByRole('button', { name: 'Replace everything' }).click()
  await expect(status).toHaveText('Added: 0. Updated: 0. Deleted: 1.')
  await expect(page.getByText('Cash in the portfolio: 152 USD')).toBeVisible()
})
