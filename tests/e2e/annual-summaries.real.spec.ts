import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { signIn, createAccount, expectRestricted } from '../real-api/accounts'
import { post, switchTo } from '../real-api/portfolio-fixture'
import { draftFor } from '../real-api/annual-draft-fixture'

async function exported(page: Page) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download JSON' }).click(),
  ])
  expect(file.suggestedFilename()).toMatch(
    /^ziapp-annual-preparation-2025-[a-f0-9]{32}\.json$/,
  )
  return readFile((await file.path())!)
}
async function save(page: Page) {
  await page.getByLabel(/I reviewed the selected portfolios/).check()
  await page.getByLabel(/I checked the selected drafts/).check()
  await page.getByRole('button', { name: 'Save preparation draft' }).click()
  await expect(
    page.getByRole('heading', { name: '2025 preparation draft' }),
  ).toBeVisible()
}

test('2025 summary keeps two selected FIFO drafts, omissions, declared inputs and exact saved JSON after a correction', async ({
  page,
}) => {
  test.slow()
  await signIn(page)
  const email = await createAccount(page)
  const stock = await post(page, '/instruments', {
    name: 'Annual fixture',
    symbol: 'AS' + randomUUID().slice(0, 7),
    type: 'Stock',
  })
  expect(stock.status).toBe(201)
  await switchTo(page, email)
  const gain = await draftFor(page, stock.data.id, 'Annual gain', '50', '300')
  const loss = await draftFor(page, stock.data.id, 'Archived loss', '150', '50')
  expect((await post(page, loss.base + '/archive')).status).toBe(200)
  const omitted = await post(page, '/portfolios', { name: 'Review separately' })
  expect(omitted.status).toBe(201)
  await page
    .getByRole('link', { name: 'Annual preparation summary', exact: true })
    .click()
  await page.getByRole('link', { name: 'Prepare a summary' }).click()
  await page.getByLabel('Report year').selectOption('2025')
  for (const [draft, alias] of [
    [gain, 'Account G'],
    [loss, 'Account L'],
  ] as const) {
    await page.getByLabel('Choose a portfolio').selectOption(draft.portfolioId)
    await page.getByRole('radio', { name: new RegExp(draft.id) }).check()
    await page.getByLabel('Broker account reference (optional)').fill(alias)
  }
  await page.getByText('Omitted portfolios (1)').click()
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Review separately' }),
  ).toBeVisible()
  await page.getByLabel('Outside investment coverage').selectOption('Provided')
  await page.getByLabel('Unique statement reference').fill('Statement A')
  await page.getByLabel('Description', { exact: true }).fill('Outside sale')
  await page.getByLabel('Activity covered').fill('Separate broker')
  await page.getByLabel('Signed gain or loss (UAH)').fill('-0.123456789012')
  await page.getByLabel('Supporting document reference').fill('Page 4')
  await page.getByLabel('Prior-loss coverage').selectOption('Provided')
  await page.getByLabel('Loss claimed (UAH)').fill('1000')
  await page.getByLabel('Previously used (UAH)').fill('200')
  await page
    .getByLabel('Supporting document reference')
    .last()
    .fill('2024 claim')
  await save(page)
  const path = new URL(page.url()).pathname
  const original = await exported(page),
    document = JSON.parse(original.toString())
  expect(document.selectedReportsSubtotal.profitUah).toBe('6000')
  expect(document.externalProfitSubtotalUah).toBe('-0.123456789012')
  expect(document.omittedPortfolioIds).toEqual([omitted.data.id])
  expect(document.reviewIssues).toContain('PriorLossClaimsNotApplied')
  expect(document.inputs.priorLossClaims[0].previouslyUsedUah).toBe('200')
  const total = page
    .getByRole('table', { name: 'Selected portfolio subtotal' })
    .getByRole('row', { name: /Net realized gain or loss/ })
  await expect(total.getByRole('cell')).toHaveText(['150.00', '6,000.00'])
  const compare = () =>
    page.getByRole('button', { name: 'Compare with current inputs' }).click()
  await compare()
  await expect(
    page.getByText(
      'The portfolio inventory and selected sources match this saved draft.',
    ),
  ).toBeVisible()
  const correction = await post(
    page,
    gain.base + '/trades/' + gain.saleId + '/corrections',
    {
      reason: 'Revised sale',
      replacement: {
        instrumentId: stock.data.id,
        side: 'Sell',
        executedAt: '2025-01-01T11:00:00+02:00',
        quantity: '1',
        unitPriceUsd: '301',
        feeUsd: '0',
      },
    },
  )
  expect(correction.status).toBe(201)
  expect(
    (
      await post(
        page,
        gain.base + '/trades/' + correction.data.id + '/exchange-rate/resolve',
      )
    ).status,
  ).toBe(200)
  expect(
    (await post(page, gain.base + '/tax-reports', { taxYear: 2025 })).status,
  ).toBe(201)
  expect(
    (await post(page, '/portfolios', { name: 'Added later' })).status,
  ).toBe(201)
  await page.reload()
  await compare()
  await expect(page.getByText('Source ledger inputs changed.')).toBeVisible()
  await expect(
    page.getByText('The portfolio inventory changed.', { exact: false }),
  ).toBeVisible()
  expect(await exported(page)).toEqual(original)
  await page.getByRole('link', { name: 'Saved annual summaries' }).click()
  await page.getByRole('link', { name: 'Prepare a summary' }).click()
  await page.getByLabel('Report year').selectOption('2025')
  await page.getByLabel('Outside investment coverage').selectOption('None')
  await save(page)
  const empty = JSON.parse((await exported(page)).toString())
  expect(empty.externalProfitSubtotalUah).toBe('0')
  expect(empty.selectedReportsSubtotal.profitUah).toBe('0')
  expect(empty.inputs.priorLossCoverage).toBe('Unknown')
  await switchTo(page)
  await page.goto(path)
  await expectRestricted(page)
  expect(
    await page.evaluate(
      async (p) =>
        Promise.all(
          ['', '/current-status', '/export'].map(
            async (suffix) => (await fetch('/api' + p + suffix)).status,
          ),
        ),
      path,
    ),
  ).toEqual([403, 403, 403])
  expect((await post(page, '/annual-summaries', document.inputs)).status).toBe(
    403,
  )
})
