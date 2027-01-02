import { test, expect } from '@playwright/test'
import { signIn, createAccount, expectRestricted } from '../real-api/accounts'
import { post, switchTo } from '../real-api/portfolio-fixture'

test('cash editor and synthetic daily comparison reconcile with the ledger and enforce portfolio access', async ({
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
  await page.goto(base + '/performance')
  await page.getByLabel('From', { exact: true }).fill('2025-02-03')
  await page.getByLabel('To', { exact: true }).fill('2025-02-06')
  await page.getByRole('button', { name: 'Apply dates' }).click()
  await expect(page.locator('.portfolio-panel .perf-warning')).toContainText(
    'Opening cash unavailable',
  )
  const statement = page.getByRole('button', { name: 'Cash statement' })
  await statement.click()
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
  const metrics = page.locator('.perf-metrics dd')
  await expect(metrics).toHaveText(['11.10%', '7.10%', '4.00 pp'])
  await page.reload()
  await expect(metrics).toHaveText(['11.10%', '7.10%', '4.00 pp'])
  await page.getByRole('button', { name: 'Value (USD)', exact: true }).click()
  await expect(metrics).toHaveText(['1,122.10', '123.10', '999.00'])
  await statement.click()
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
  await statement.click()
  await expect(page.getByLabel('Opening cash (USD)')).toBeDisabled()
  await expect(
    page.getByRole('button', { name: 'Save statement' }),
  ).toHaveCount(0)
  await switchTo(page)
  await page.goto(base + '/performance')
  await expectRestricted(page)
})
