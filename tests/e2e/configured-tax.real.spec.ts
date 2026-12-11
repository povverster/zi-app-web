import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { signIn, createAccount } from '../real-api/accounts'
import { post, switchTo } from '../real-api/portfolio-fixture'

async function draftFor(
  page: Page,
  instrumentId: string,
  name: string,
  buy: string,
  sell: string,
) {
  const pf = await post(page, '/portfolios', { name })
  expect(pf.status).toBe(201)
  const base = '/portfolios/' + pf.data.id
  for (const [side, price, hour] of [
    ['Buy', buy, '10'],
    ['Sell', sell, '11'],
  ]) {
    const tr = await post(page, base + '/trades', {
      instrumentId,
      side,
      executedAt: '2025-01-01T' + hour + ':00:00+02:00',
      quantity: '1',
      unitPriceUsd: price,
      feeUsd: '0',
    })
    expect(tr.status).toBe(201)
    expect(
      (
        await post(
          page,
          base + '/trades/' + tr.data.id + '/exchange-rate/resolve',
        )
      ).status,
    ).toBe(200)
  }
  const draft = await post(page, base + '/tax-reports', { taxYear: 2025 })
  expect(draft.status).toBe(201)
  return {
    base,
    path: base + '/tax-reports/' + draft.data.id,
    id: draft.data.id,
  }
}
async function rates(
  page: Page,
  income: string,
  levy: string,
  dividend: string,
) {
  await page
    .getByLabel('Investment income tax (%)', { exact: true })
    .fill(income)
  await page.getByLabel('Military levy (%)', { exact: true }).fill(levy)
  await page
    .getByLabel('Dividend income tax (%)', { exact: true })
    .fill(dividend)
  const response = page.waitForResponse(
    (r) =>
      r.request().method() === 'POST' && r.url().includes('/api/tax-settings/'),
  )
  await page.getByRole('button', { name: 'Save rates for this year' }).click()
  const result = await response
  expect(result.status()).toBe(201)
  return (await result.json()).id as string
}
async function configure(page: Page, path: string, settingsId: string) {
  await page.goto(path)
  await page
    .getByRole('button', { name: 'Calculate tax from this draft' })
    .click()
  await expect(
    page.getByRole('button', { name: 'Save tax report' }),
  ).toBeDisabled()
  await page.getByLabel('Rate revision for 2025').selectOption(settingsId)
  await page.getByRole('button', { name: 'Save tax report' }).click()
  await expect(
    page.getByRole('heading', { name: 'Tax report for 2025', exact: true }),
  ).toBeVisible()
  return new URL(page.url()).pathname
}
async function exportBytes(page: Page, format: 'json' | 'csv') {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page
      .getByRole('button', { name: 'Download ' + format.toUpperCase() })
      .click(),
  ])
  expect(download.suggestedFilename()).toMatch(
    new RegExp('^ziapp-configured-tax-2025-[a-f0-9]{32}[.]' + format + '$'),
  )
  return readFile((await download.path())!)
}
test('year-specific settings preserve signed losses and immutable tax amounts for active and archived portfolios', async ({
  page,
}) => {
  test.slow()
  await signIn(page)
  const email = await createAccount(page)
  const stock = await post(page, '/instruments', {
    name: 'Tax fixture',
    symbol: 'CT' + randomUUID().slice(0, 7).toUpperCase(),
    exchangeCode: 'TEST',
    type: 'Stock',
  })
  expect(stock.status).toBe(201)
  await switchTo(page, email)
  const loss = await draftFor(page, stock.data.id, 'Tax loss', '300', '50')
  const gain = await draftFor(page, stock.data.id, 'Tax gain', '50', '300')
  await page.goto(loss.path)
  await page
    .getByRole('button', { name: 'Calculate tax from this draft' })
    .click()
  await expect(
    page.getByText('No rates have been saved for 2025.'),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Manage rates for 2025' }).click()
  await expect(page.getByLabel('Military levy (%)')).toHaveValue('')
  const original = await rates(page, '18', '5', '9')
  await page.getByRole('link', { name: 'Open source portfolio draft' }).click()
  await expect(page).toHaveURL(loss.path)
  expect((await post(page, loss.base + '/archive')).status).toBe(200)
  const oldLoss = await configure(page, loss.path, original)
  const amount = (name: string) =>
    page
      .getByRole('table', { name: 'Sales result and tax payable' })
      .getByRole('rowheader', { name, exact: true })
      .locator('..')
      .getByRole('cell')
  await expect(amount('Loss for declaration preparation')).toHaveText('-10000')
  await expect(amount('Total tax payable')).toHaveText('0.00')
  const oldGain = await configure(page, gain.path, original)
  await expect(amount('Investment income tax')).toHaveText('1800.00')
  await expect(amount('Military levy')).toHaveText('500.00')
  await expect(amount('Total tax payable')).toHaveText('2300.00')
  const json = await exportBytes(page, 'json'),
    csv = await exportBytes(page, 'csv')
  expect(JSON.parse(json.toString()).settings.id).toBe(original)
  expect(JSON.parse(json.toString()).dividendStatus).toBe('NotIncluded')
  expect(csv.toString()).toContain('"2300.00"')
  await page.getByRole('link', { name: 'Tax settings', exact: true }).click()
  await page.getByLabel('Report year').selectOption('2024')
  await expect(page.getByLabel('Investment income tax (%)')).toHaveValue('')
  const other = await rates(page, '0', '0', '0')
  await page.getByLabel('Report year').selectOption('2025')
  await expect(page.getByLabel('Investment income tax (%)')).toHaveValue('18')
  const revised = await rates(page, '10', '1', '8')
  await page.goto(oldGain)
  await page.getByRole('button', { name: 'Check source and rates' }).click()
  await expect(page.getByText(/earlier rate revision/)).toBeVisible()
  await expect(page.getByText(/inputs match the saved source/)).toBeVisible()
  await expect(amount('Total tax payable')).toHaveText('2300.00')
  expect(await exportBytes(page, 'json')).toEqual(json)
  expect(await exportBytes(page, 'csv')).toEqual(csv)
  await configure(page, gain.path, revised)
  await expect(amount('Total tax payable')).toHaveText('1100.00')
  await configure(page, gain.path, original)
  await expect(amount('Total tax payable')).toHaveText('2300.00')
  await page.getByRole('link', { name: 'Saved tax reports' }).click()
  await expect(
    page.getByRole('link', { name: /Tax report for 2025/ }),
  ).toHaveCount(3)
  const wrongYear = await post(page, gain.base + '/configured-tax-reports', {
    sourceReportId: gain.id,
    settingsId: other,
  })
  expect(wrongYear.status).toBe(400)
  expect(wrongYear.data.code).toBe('YearMismatch')
  await switchTo(page)
  await page.goto(oldLoss)
  await expect(page.getByRole('alert')).toContainText('Portfolio unavailable')
  expect(
    await page.evaluate(
      async (path) =>
        Promise.all(
          [
            '/api/tax-settings/2025',
            '/api' + path,
            '/api' + path + '/export?format=json',
          ].map(async (u) => (await fetch(u)).status),
        ),
      oldGain,
    ),
  ).toEqual([404, 404, 404])
})
