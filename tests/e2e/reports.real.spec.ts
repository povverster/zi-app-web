import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { signIn, createAccount } from '../real-api/accounts'
import { post, switchTo } from '../real-api/portfolio-fixture'

async function download(page: Page, format: 'csv' | 'json') {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page
      .getByRole('button', { name: 'Download ' + format.toUpperCase() })
      .click(),
  ])
  expect(file.suggestedFilename()).toMatch(
    new RegExp('^ziapp-draft-2025-[a-f0-9]{32}[.]' + format + '$'),
  )
  return readFile((await file.path())!)
}
test('saved annual reports keep signed figures and export bytes after a sale correction', async ({
  page,
}) => {
  test.slow()
  await signIn(page)
  const email = await createAccount(page)
  const instrument = await post(page, '/instruments', {
    symbol: 'R' + randomUUID().slice(0, 8).toUpperCase(),
    exchangeCode: 'TEST',
    name: 'Annual sales fixture',
    type: 'Etf',
  })
  expect(instrument.status).toBe(201)
  await switchTo(page, email)
  const portfolio = await post(page, '/portfolios', { name: 'Annual results' })
  expect(portfolio.status).toBe(201)
  const base = '/portfolios/' + portfolio.data.id
  const purchase = {
    instrumentId: instrument.data.id,
    side: 'Buy',
    executedAt: '2025-01-01T11:00:00+02:00',
    quantity: '3',
    unitPriceUsd: '100',
    feeUsd: '3',
  }
  const sale = {
    ...purchase,
    side: 'Sell',
    executedAt: '2025-01-03T11:00:00+02:00',
    quantity: '1',
    unitPriceUsd: '90',
    feeUsd: '1',
  }
  const buy = await post(page, base + '/trades', purchase),
    sell = await post(page, base + '/trades', sale)
  expect([buy.status, sell.status]).toEqual([201, 201])
  await page.goto(base)
  await page.getByRole('link', { name: 'Annual portfolio reports' }).click()
  const selectYear = () => page.getByLabel('Report year').selectOption('2025')
  const save = () =>
    page.getByRole('button', { name: 'Save a new draft' }).click()
  await selectYear()
  await save()
  await expect(page.getByRole('alert')).toContainText(
    'Resolve the exchange rates',
  )
  await expect(page.getByRole('link', { name: /Rate pending/ })).toHaveCount(2)
  for (const tr of [buy, sell])
    expect(
      (
        await post(
          page,
          base + '/trades/' + tr.data.id + '/exchange-rate/resolve',
        )
      ).status,
    ).toBe(200)
  await save()
  const head = page.getByRole('heading', { name: 'Draft for 2025' })
  await expect(head).toBeVisible()
  const oldPath = new URL(page.url()).pathname
  const result = page
    .getByRole('table', { name: 'Realized result for the report year' })
    .getByRole('row', { name: /Net realized gain or loss/ })
    .getByRole('cell')
  await expect(result).toHaveText(['-12', '-391'])
  await page.getByText('Realized FIFO matches (1)').click()
  await expect(
    page.getByRole('table', { name: 'Result for matched units' }),
  ).toContainText('-391')
  const originalJson = await download(page, 'json'),
    originalCsv = await download(page, 'csv')
  const document = JSON.parse(originalJson.toString())
  expect(document.totals.profitUah).toBe('-391')
  expect(document.matches[0].values.saleTradeId).toBe(sell.data.id)
  expect(originalCsv.toString()).toContain('"-12","-391"')
  const compare = () =>
    page.getByRole('button', { name: 'Compare with current inputs' }).click()
  await compare()
  await expect(page.getByText('Current inputs match this draft.')).toBeVisible()
  const correction = await post(
    page,
    base + '/trades/' + sell.data.id + '/corrections',
    {
      reason: 'Corrected sale price',
      replacement: { ...sale, unitPriceUsd: '120' },
    },
  )
  expect(correction.status).toBe(201)
  expect(
    (
      await post(
        page,
        base + '/trades/' + correction.data.id + '/exchange-rate/resolve',
      )
    ).status,
  ).toBe(200)
  expect((await post(page, base + '/archive')).status).toBe(200)
  await page.reload()
  await expect(head).toBeVisible()
  await compare()
  await expect(page.getByText(/Source inputs have changed/)).toBeVisible()
  await expect(result).toHaveText(['-12', '-391'])
  expect(await download(page, 'csv')).toEqual(originalCsv)
  expect(await download(page, 'json')).toEqual(originalJson)
  await page.getByRole('link', { name: 'Saved drafts' }).click()
  await expect(page.getByText('Archived', { exact: true })).toBeVisible()
  await save()
  await expect(head).toBeVisible()
  await expect(result).toHaveText(['18', '839'])
  expect(new URL(page.url()).pathname).not.toBe(oldPath)
  await page.getByRole('link', { name: 'Saved drafts' }).click()
  await expect(page.getByRole('link', { name: /Draft for 2025/ })).toHaveCount(
    2,
  )
  await page.getByLabel('Report year').selectOption('2024')
  await save()
  await expect(
    page.getByRole('heading', { name: 'Draft for 2024' }),
  ).toBeVisible()
  await expect(result).toHaveText(['0', '0'])
  await switchTo(page)
  await page.goto(oldPath)
  await expect(page.getByRole('alert')).toContainText('Portfolio unavailable')
  expect(
    await page.evaluate(
      async (path) =>
        Promise.all(
          [
            '',
            '/current-status',
            '/export?format=json',
            '/export?format=csv',
          ].map(async (part) => (await fetch('/api' + path + part)).status),
        ),
      oldPath,
    ),
  ).toEqual([404, 404, 404, 404])
})
