import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { createAccount, signIn } from '../real-api/accounts'
import { post, switchTo } from '../real-api/portfolio-fixture'
import { tradeRows } from '../real-api/broker-workbook'

test('a Freedom24 file adds, updates and replaces the trades of one portfolio', async ({
  page,
}) => {
  test.slow()
  const id = randomUUID().slice(0, 8).toUpperCase()
  const held = 'H' + id,
    late = 'L' + id
  const add = (symbol: string) =>
    post(page, '/instruments', {
      symbol,
      exchangeCode: 'NYSE',
      name: 'Invented asset',
      type: 'Etf',
    })
  await signIn(page)
  const email = await createAccount(page)
  expect((await add(held)).status).toBe(201)
  await switchTo(page, email)
  const { data } = await post(page, '/portfolios', {
    name: 'Import acceptance',
    baseCurrencyCode: 'USD',
  })
  const base = '/portfolios/' + data.id
  await page.goto(base)
  await page.getByRole('link', { name: 'Import trades from Freedom24' }).click()
  const status = page.getByRole('status')
  async function check(...rows: Parameters<typeof tradeRows>) {
    await page.getByLabel('Trades file (.xlsx)').setInputFiles({
      name: 'Trades.xlsx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: tradeRows(...rows),
    })
    await page.getByRole('button', { name: 'Check file' }).click()
    await expect(status).toBeVisible()
  }
  const first = { number: 1, ticker: held + '.US' }
  const sale = { ...first, number: 2, day: 1, side: 'Sell' as const }
  const other = { number: 3, ticker: late + '.US', day: 2 }

  // An asset outside the catalog stops everything until an administrator adds it.
  await check(first, sale, other)
  await expect(status).toHaveText(
    'This file cannot be imported yet. Nothing was saved.',
  )
  await expect(page.getByText(late)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Danger zone' })).toHaveCount(0)
  await switchTo(page)
  expect((await add(late)).status).toBe(201)
  await switchTo(page, email)

  await page.goto(base + '/trades/import')
  await check(first, sale, other, { number: 4, ticker: 'EUR/USD' })
  await expect(status).toHaveText('New trades: 3. Changed trades: 0.')
  await expect(page.getByText(/currency exchanges: 1\./)).toBeVisible()
  await page.getByRole('button', { name: 'Import trades: 3' }).click()
  await expect(status).toHaveText('Added: 3. Updated: 0. Deleted: 0.')

  // The same number with another fee is a change, not a new trade.
  await page.getByRole('button', { name: 'Check another file' }).click()
  await check(first, { ...sale, fee: 3 })
  await expect(status).toHaveText('New trades: 0. Changed trades: 1.')
  await expect(page.getByText(/: 1 → 3$/)).toBeVisible()
  await page.getByRole('button', { name: 'Import trades: 1' }).click()
  await expect(status).toHaveText('Added: 0. Updated: 1. Deleted: 0.')
  await page.getByRole('link', { name: 'All trades' }).last().click()
  await expect(page.locator('.trade-list li')).toHaveCount(3)

  await page.getByRole('link', { name: 'Import trades from Freedom24' }).click()
  await check(first)
  const zone = page.getByRole('region', { name: 'Danger zone' })
  await expect(zone.getByText('Trades that will be deleted: 2')).toBeVisible()
  await zone.getByRole('button', { name: 'Replace all trades' }).click()
  await zone
    .getByLabel('Type “Import acceptance” to confirm')
    .fill('Import acceptance')
  await zone.getByRole('button', { name: 'Replace all trades' }).click()
  await expect(status).toHaveText('Added: 0. Updated: 0. Deleted: 2.')
  await page.getByRole('link', { name: 'All trades' }).last().click()
  await page.getByLabel('Include replaced and deleted trades').check()
  await expect(page.locator('.trade-list li')).toHaveCount(1)
  await page.getByRole('link', { name: 'Correction history' }).click()
  await expect(page.getByText('No corrections on this page.')).toBeVisible()
})
