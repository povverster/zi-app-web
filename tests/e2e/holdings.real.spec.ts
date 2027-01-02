import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { signIn, createAccount, expectRestricted } from '../real-api/accounts'

import { post, switchTo } from '../real-api/portfolio-fixture'
test('FIFO holdings reconcile with split revisions across accounts, archives and historical cutoffs', async ({
  page,
}) => {
  test.slow()
  await signIn(page)
  const email = await createAccount(page)
  const symbol = 'H' + randomUUID().slice(0, 8).toUpperCase()
  const instrument = await post(page, '/instruments', {
    name: 'Holdings fixture',
    symbol,
    type: 'Stock',
  })
  expect(instrument.status).toBe(201)
  const splits = '/instruments/' + instrument.data.id + '/splits'
  await switchTo(page, email)
  const portfolio = await post(page, '/portfolios', { name: 'FIFO acceptance' })
  expect(portfolio.status).toBe(201)
  const base = '/portfolios/' + portfolio.data.id
  const buy = {
    instrumentId: instrument.data.id,
    side: 'Buy',
    executedAt: '2025-01-01T14:00:00+02:00',
    quantity: '3',
    unitPriceUsd: '100',
    feeUsd: '3',
  }
  const purchase = await post(page, base + '/trades', buy)
  const sale = await post(page, base + '/trades', {
    ...buy,
    side: 'Sell',
    executedAt: '2025-01-03T14:00:00+02:00',
    quantity: '1',
    unitPriceUsd: '120',
    feeUsd: '1',
  })
  expect([purchase.status, sale.status]).toEqual([201, 201])
  await page.goto(base)
  await page.getByRole('link', { name: 'Holdings', exact: true }).click()
  const position = page.locator('.positions > details')
  const line = position.locator('summary')
  const quantity = line.locator(':scope > span', { hasText: 'Quantity' })
  const results = page.getByRole('tab', { name: 'Realized results' })
  await expect(quantity).toHaveText('Quantity 2')
  await line.click()
  await expect(
    position.getByRole('listitem').filter({ hasText: 'Rate pending' }),
  ).toHaveCount(2)
  await results.click()
  await expect(page.getByText(/Portfolio totals are pending/)).toBeVisible()
  // The test runner seeded these two dates in its isolated cache.
  await page
    .getByRole('button', { name: 'Get NBU rates for all trades' })
    .click()
  await expect(page.getByText('Rates added: 2.')).toBeFocused()
  const profit = page
    .getByRole('table', { name: 'Sales up to this date' })
    .getByRole('row', { name: /Net realized gain or loss/ })
  await expect(profit.getByRole('cell')).toHaveText(['18.00', '839.00'])
  await page.getByRole('tab', { name: 'You hold: 1' }).click()
  await expect(line).toContainText('Net result, USD 18.00')
  await expect(line).toContainText('Net result, UAH 839.00')
  await line.click()
  await expect(
    position
      .getByRole('table', { name: 'Open FIFO lots' })
      .getByRole('row', { name: /^Jan 1, 2025 14:00/ })
      .getByRole('cell'),
  ).toHaveText(['2', '40.0000', '200.00', '8,000.00', '2.00', '80.00'])
  await expect(
    position.getByRole('link', { name: 'Jan 3, 2025 14:00' }),
  ).toHaveAttribute('href', base + '/trades/' + sale.data.id)
  await page.goto(splits)
  await expect(page.getByText('No split records on this page.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Record a split' })).toHaveCount(
    0,
  )
  const input = {
    effectiveAt: '2025-01-02T00:00:00-05:00',
    numerator: '2',
    denominator: '1',
    sourceReference: 'Synthetic issuer notice',
  }
  expect((await post(page, splits, input)).status).toBe(403)
  await page.goto(base)
  await page.getByRole('tab', { name: 'Import and settings' }).click()
  await page.getByRole('button', { name: 'Archive portfolio' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('Archived', { exact: true })).toBeVisible()
  await switchTo(page)
  await page.goto(base + '/holdings')
  await expectRestricted(page)
  expect(
    await page.evaluate(
      async (url) => (await fetch('/api' + url)).status,
      base + '/holdings',
    ),
  ).toBe(403)
  await page.goto('/instruments')
  await page.getByLabel('Symbol or name').fill(symbol)
  // The portfolio above uses this asset, so it can be opened but not deleted.
  await expect(page.getByLabel('Select ' + symbol)).toBeDisabled()
  await page.getByRole('link', { name: new RegExp(symbol) }).click()
  await page.getByRole('link', { name: 'Record a split' }).click()
  await page.getByLabel('Split date').fill('2025-01-02')
  await page.getByLabel('New units').fill('2')
  await page.getByLabel('For this many old units').fill('1')
  await page.getByLabel('Source reference').fill(input.sourceReference)
  await page.getByRole('button', { name: 'Review split' }).click()
  await expect(page.getByText(/every portfolio/)).toBeVisible()
  await page.getByRole('button', { name: 'Confirm split', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Split details' }),
  ).toBeVisible()
  await expect(page.getByText('2 : 1', { exact: true })).toBeVisible()
  await expect(page.getByText('Jan 2, 2025 00:00')).toBeVisible()
  const original = page.url()
  await switchTo(page, email)
  await page.goto(base + '/holdings')
  await expect(quantity).toHaveText('Quantity 5')
  await results.click()
  await expect(profit.getByRole('cell')).toHaveText(['68.50', '2,859.00'])
  await page.getByLabel('Date (optional)').fill('2025-01-01')
  await page.getByRole('button', { name: 'Show holdings', exact: true }).click()
  // The address keeps the date and the tab.
  await expect(page).toHaveURL(/\?asOf=2025-01-01&tab=results$/)
  await page.reload()
  await expect(profit.getByRole('cell')).toHaveText(['0.00', '0.00'])
  await page.getByRole('tab', { name: 'You hold: 1' }).click()
  await expect(quantity).toHaveText('Quantity 3')
  await switchTo(page)
  await page.goto(original)
  await page.getByRole('link', { name: 'Correct split' }).click()
  await page.getByLabel('New units').fill('3')
  await page.getByLabel('Reason for correction').fill('Revised issuer notice')
  await page.getByRole('button', { name: 'Review split' }).click()
  await page.getByRole('button', { name: 'Confirm split correction' }).click()
  await expect(
    page.getByRole('heading', { name: 'Split details' }),
  ).toBeVisible()
  await expect(page.getByText('3 : 1', { exact: true })).toBeVisible()
  await expect(page.getByText('Revised issuer notice')).toBeVisible()
  await page.getByRole('link', { name: 'Previous split revision' }).click()
  await expect(page.getByText('Old version', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Correct split' })).toHaveCount(0)
  await page
    .getByRole('link', { name: 'All splits for this instrument' })
    .click()
  await page.getByLabel('Show old versions of corrected splits').check()
  await expect(page.locator('.trade-list li')).toHaveCount(2)
  await switchTo(page, email)
  await page.goto(base + '/holdings')
  await expect(quantity).toHaveText('Quantity 8')
})
