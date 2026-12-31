import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import {
  signIn,
  createAccount,
  expectRestricted,
  followNavigation,
} from '../real-api/accounts'

test('trade entry, sell validation, corrections, archive and owner isolation persist in PostgreSQL', async ({
  page,
}) => {
  test.slow()
  await signIn(page)
  const trader = await createAccount(page)
  const symbol = 'ZI' + randomUUID().slice(0, 8).toUpperCase()
  await followNavigation(page, 'Stock and ETF splits')
  await page.getByRole('button', { name: 'Add catalog instrument' }).click()
  await page.getByLabel('Symbol', { exact: true }).fill(symbol)
  await page.getByLabel('Exchange code').selectOption('NASDAQ')
  await page.getByLabel('Instrument name').fill('Acceptance fund')
  await page.getByLabel('Instrument type').selectOption('Etf')
  await page.getByRole('button', { name: 'Save and select instrument' }).click()
  await expect(page.getByText('No split records on this page.')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page, trader)
  await page.goto('/portfolios/new')
  await page.getByLabel('Portfolio name').fill('Trade acceptance')
  await page.getByRole('button', { name: 'Create portfolio' }).click()
  const history = page.getByRole('link', { name: 'Trade history', exact: true })
  await history.click()
  const base = new URL(page.url()).pathname
  await page.getByRole('link', { name: 'Record a trade' }).click()
  await expect(
    page.getByRole('button', { name: 'Add catalog instrument' }),
  ).toHaveCount(0)
  await page.getByLabel('Symbol, exchange or name').fill(symbol)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('button', { name: new RegExp(symbol) }).click()
  await expect(
    page.getByRole('button', { name: 'Change instrument' }),
  ).toBeVisible()
  const time = '2025-12-31T23:50:00.123456-05:00'
  await page.getByLabel('Broker timestamp', { exact: true }).fill(time)
  await page.getByLabel('Quantity', { exact: true }).fill('12.123456789123')
  await page.getByLabel('Unit price (USD)').fill('25.25')
  await page.getByLabel('Fee (USD)', { exact: true }).fill('0.000000000001')
  await page.getByLabel('Broker transaction ID').fill('FIRST')
  await page.getByRole('button', { name: 'Save trade' }).click()
  await expect(
    page.getByRole('heading', { name: 'Trade details' }),
  ).toBeVisible()
  const original = page.url()
  await page.reload()
  await expect(page.getByText(time, { exact: true })).toBeVisible()
  await expect(page.getByText('12.123456789123', { exact: true })).toBeVisible()
  await expect(page.getByText('Rate pending', { exact: true })).toBeVisible()
  await page.goto(base + '/new')
  await page.getByLabel('Symbol, exchange or name').fill(symbol)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('button', { name: new RegExp(symbol) }).click()
  await page.getByLabel('Trade side').selectOption('Sell')
  await page
    .getByLabel('Broker timestamp', { exact: true })
    .fill('2026-01-02T09:30:00-05:00')
  await page.getByLabel('Quantity', { exact: true }).fill('1')
  await page.getByLabel('Unit price (USD)').fill('19')
  await page.getByLabel('Broker transaction ID').fill('FIRST')
  await page.getByRole('button', { name: 'Save trade' }).click()
  await expect(page.getByRole('alert')).toContainText('already exists')
  await page.getByLabel('Broker transaction ID').fill('SECOND')
  await page.getByLabel('Quantity', { exact: true }).fill('13')
  await page.getByRole('button', { name: 'Save trade' }).click()
  await expect(page.getByRole('alert')).toContainText('exceed the units')
  await page.getByLabel('Quantity', { exact: true }).fill('1')
  await page.getByRole('button', { name: 'Save trade' }).click()
  await expect(page.getByText('Sell', { exact: true })).toBeVisible()
  await page.goto(original)
  await page.getByRole('link', { name: 'Correct trade' }).click()
  await expect(
    page.getByLabel('Broker timestamp', { exact: true }),
  ).toHaveValue(time)
  await page.getByLabel('Unit price (USD)').fill('25.26')
  await page
    .getByLabel('Reason for correction')
    .fill('Corrected broker confirmation')
  await page.getByRole('button', { name: 'Save correction' }).click()
  await expect(page.getByText('25.26', { exact: true })).toBeVisible()
  const replacement = page.url()
  await page.getByRole('link', { name: 'Correction history' }).click()
  await expect(page.getByText('Corrected broker confirmation')).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Replacement trade' }),
  ).toHaveAttribute('href', new URL(replacement).pathname)
  await page.getByRole('link', { name: 'Original trade' }).click()
  await expect(
    page.getByText('Replaced or deleted', { exact: true }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Correct trade' })).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Resolve rate for broker date' }),
  ).toHaveCount(0)
  await page.getByRole('link', { name: 'All trades' }).click()
  await expect(page.locator('.trade-list li')).toHaveCount(2)
  await page.getByLabel('Include replaced and deleted trades').check()
  await expect(page.locator('.trade-list li')).toHaveCount(3)
  await page.getByRole('link', { name: 'Trade acceptance' }).click()
  await page.getByRole('button', { name: 'Archive portfolio' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('Archived', { exact: true })).toBeVisible()
  await page.goto(replacement)
  await expect(page.getByText('Rate pending', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Correct trade' })).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Resolve rate for broker date' }),
  ).toHaveCount(0)
  const archived = await page.evaluate(async (path) => {
    const { token } = await (await fetch('/api/auth/csrf')).json()
    const response = await fetch('/api' + path + '/exchange-rate/resolve', {
      method: 'POST',
      headers: { 'X-CSRF-TOKEN': token },
    })
    return [response.status, (await response.json()).code]
  }, new URL(replacement).pathname)
  expect(archived).toEqual([409, 'Archived'])
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page)
  await page.goto(replacement)
  await expectRestricted(page)
  const statuses = await page.evaluate(
    async (path) =>
      Promise.all(
        [path, path + '/exchange-rate'].map(
          async (url) => (await fetch('/api' + url)).status,
        ),
      ),
    new URL(replacement).pathname,
  )
  expect(statuses).toEqual([403, 403])
})
