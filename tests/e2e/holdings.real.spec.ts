import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { signIn, createAccount } from '../real-api/accounts'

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
    exchangeCode: 'TEST',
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
  const position = page.locator('.ledger-position')
  await expect(
    position.getByText('TEST · Quantity 2', { exact: true }),
  ).toBeVisible()
  await expect(
    position.getByRole('link', { name: /Rate pending/ }),
  ).toHaveCount(2)
  await expect(page.getByText(/Portfolio totals are pending/)).toBeVisible()
  for (const trade of [purchase, sale]) {
    // The test runner seeded these two dates in its isolated cache.
    expect(
      (
        await post(
          page,
          base + '/trades/' + trade.data.id + '/exchange-rate/resolve',
        )
      ).status,
    ).toBe(200)
  }
  await page.reload()
  const profit = page
    .getByRole('table', { name: 'Sales through the cutoff' })
    .getByRole('row', { name: /Net realized gain or loss/ })
  await expect(profit.getByRole('cell')).toHaveText(['18', '839'])
  await position.getByText('Open FIFO lots (1)').click()
  await expect(
    position
      .getByRole('row', { name: /Purchase cost before fees/ })
      .getByRole('cell'),
  ).toHaveText(['200', '8000'])
  await position.getByText('Realized FIFO matches (1)').click()
  await expect(
    position.getByRole('link', { name: /Sale trade/ }),
  ).toHaveAttribute('href', base + '/trades/' + sale.data.id)
  await page.goto(splits)
  await expect(page.getByText('No split records on this page.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Record a split' })).toHaveCount(
    0,
  )
  const input = {
    effectiveAt: '2025-01-02T14:00:00+02:00',
    numerator: '2',
    denominator: '1',
    sourceReference: 'Synthetic issuer notice',
  }
  expect((await post(page, splits, input)).status).toBe(403)
  await page.goto(base)
  await page.getByRole('button', { name: 'Archive portfolio' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('Archived', { exact: true })).toBeVisible()
  await switchTo(page)
  await page.goto(base + '/holdings')
  await expect(page.getByRole('alert')).toContainText('Portfolio unavailable')
  expect(
    await page.evaluate(
      async (url) => (await fetch('/api' + url)).status,
      base + '/holdings',
    ),
  ).toBe(404)
  await page.goto('/instruments')
  await page.getByLabel('Symbol, exchange or name').fill(symbol)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('button', { name: new RegExp(symbol) }).click()
  await page.getByRole('link', { name: 'Record a split' }).click()
  await page.getByLabel('Original effective timestamp').fill(input.effectiveAt)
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
  const original = page.url()
  await switchTo(page, email)
  await page.goto(base + '/holdings')
  await expect(
    position.getByText('TEST · Quantity 5', { exact: true }),
  ).toBeVisible()
  await expect(profit.getByRole('cell')).toHaveText(['68.5', '2859'])
  await page.getByLabel('Holdings as of (optional)').fill(buy.executedAt)
  await page.getByRole('button', { name: 'Show holdings', exact: true }).click()
  await expect(
    position.getByText('TEST · Quantity 3', { exact: true }),
  ).toBeVisible()
  await page.reload()
  await expect(
    position.getByText('TEST · Quantity 3', { exact: true }),
  ).toBeVisible()
  await expect(profit.getByRole('cell')).toHaveText(['0', '0'])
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
  await expect(page.getByText('Superseded', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Correct split' })).toHaveCount(0)
  await page
    .getByRole('link', { name: 'All splits for this instrument' })
    .click()
  await page.getByLabel('Include superseded split revisions').check()
  await expect(page.locator('.trade-list li')).toHaveCount(2)
  await switchTo(page, email)
  await page.goto(base + '/holdings')
  await expect(
    position.getByText('TEST · Quantity 8', { exact: true }),
  ).toBeVisible()
})
