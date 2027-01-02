import { test, expect } from '@playwright/test'
import { signIn, createAccount, expectRestricted } from '../real-api/accounts'
import { post, switchTo } from '../real-api/portfolio-fixture'

test('the value, the profit and the shares agree with the trades, the split and the cash statement', async ({
  page,
}) => {
  page.setDefaultTimeout(10000)
  await signIn(page)
  const owner = await createAccount(page)
  const instrumentId = '01900000-0000-7000-8000-000000000001'
  const split = await post(page, '/instruments/' + instrumentId + '/splits', {
    effectiveAt: '2025-02-05T14:30:00Z',
    numerator: '2',
    denominator: '1',
    sourceReference: 'Synthetic split',
  })
  expect(split.status).toBe(201)
  await switchTo(page, owner)
  const pf = await post(page, '/portfolios', { name: 'Comparison fixture' })
  const base = '/portfolios/' + pf.data.id
  for (const [day, side, quantity, price, fee] of [
    ['03', 'Buy', '8', '100', '0'],
    ['04', 'Buy', '2', '99', '2'],
    ['06', 'Sell', '2', '55.50', '0'],
  ]) {
    const trade = await post(page, base + '/trades', {
      instrumentId,
      side,
      quantity,
      unitPriceUsd: price,
      feeUsd: fee,
      executedAt: '2025-02-' + day + 'T15:00:00Z',
    })
    expect(trade.status).toBe(201)
  }
  await page.goto(base)
  await expect(
    page.getByText(/import your deposits and dividends/),
  ).toBeVisible()
  await page.goto(base + '/cash')
  const time = async (name: string, date: string) => {
    const field = page.getByRole('group', { name, exact: true })
    await field.getByLabel('Date', { exact: true }).fill('2025-02-' + date)
    await field.getByLabel('Time', { exact: true }).fill('16:00')
    await field.getByLabel('Time zone').selectOption('New York')
  }
  await time('Opening balance as of', '03')
  await page.getByLabel('Opening cash (USD)').fill('200')
  await time('Deposits and withdrawals through', '06')
  await time('Dividends through', '06')
  for (const [day, kind, amount] of [
    ['04', 'Deposit', '100'],
    ['06', 'NetDividend', '12.10'],
    ['06', 'Withdrawal', '100'],
  ] as const) {
    await page.getByRole('button', { name: 'Add movement' }).click()
    const row = page.locator('.perf-row').last()
    await row.getByRole('combobox', { name: 'Type' }).selectOption(kind)
    await row.getByLabel('Amount (USD)').fill(amount)
    await row.getByLabel('Date', { exact: true }).fill('2025-02-' + day)
    await row.getByLabel('Time', { exact: true }).fill('16:00')
    await row.getByLabel('Time zone').selectOption('New York')
  }
  await page.getByRole('button', { name: 'Save statement' }).click()
  await expect(page.getByText('Cash statement saved.')).toBeVisible()
  await page.getByRole('link', { name: 'Comparison fixture' }).click()
  const metrics = page.locator('.perf-metrics dd')
  // 18 units at 55.50 and 123.10 in cash. At the first close it was 8 units at 100 and 200 in cash.
  // The same money in the index: 1000 * 1.05 + 100 = 1150, then 1150 * 1.02 - 100 = 1073.
  const result = ['1,122.10 USD', '+122.10 USD +12.21%', '49.10 USD']
  await expect(metrics).toHaveText(result)
  await expect(page.getByText('Feb 3, 2025 – Feb 6, 2025')).toBeVisible()
  const row = (name: string) => page.getByRole('row', { name })
  await page.getByRole('tab', { name: 'What you own' }).click()
  // First in, first out: 14 units at 50, then 4 at 49.50 with the fee of 2.
  await expect(row('ZPERF')).toHaveText(
    /89\.0%\s*999\.00\s*\+99\.00\s*\+11\.00%$/,
  )
  await expect(row('Cash')).toHaveText(/11\.0%\s*123\.10$/)
  await expect(
    page.getByText(/Last known prices: ZPERF, S&P 500 – Feb 6, 2025/),
  ).toBeVisible()
  await page.getByRole('tab', { name: 'Value' }).click()
  const plot = page.getByRole('slider')
  await plot.press('ArrowLeft')
  await expect(plot).toHaveAttribute(
    'aria-valuetext',
    'Feb 5, 2025. Your portfolio: 1,210.00 USD. Same money in the S&P 500: 1,150.00 USD. Money you put in: 1,100.00 USD',
  )
  await page.getByRole('link', { name: 'Overview' }).click()
  await expect(metrics).toHaveText(result)
  await page.goto(base + '/cash')
  await expect(page.locator('.perf-row')).toHaveCount(3)
  const first = page.locator('.perf-row').first()
  await expect(first.getByLabel('Time', { exact: true })).toHaveValue('16:00')
  await expect(first.getByLabel('Time zone')).toHaveValue('America/New_York')
  // 16:00 in New York, at the same moment in Kyiv.
  const opening = page.getByRole('group', { name: 'Opening balance as of' })
  await expect(opening.getByLabel('Time', { exact: true })).toHaveValue('23:00')
  await expect(opening.getByLabel('Time zone')).toHaveValue('Europe/Kyiv')
  expect((await post(page, base + '/archive')).status).toBe(200)
  await page.reload()
  await expect(page.getByLabel('Opening cash (USD)')).toBeDisabled()
  await expect(
    page.getByRole('button', { name: 'Save statement' }),
  ).toHaveCount(0)
  await switchTo(page)
  await page.goto(base)
  await expectRestricted(page)
})
