import AxeBuilder from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import { testAccount, testAdmin } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'
const uuid = (n: number) =>
  '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const pid = uuid(1),
  iid = uuid(2),
  sid = uuid(3),
  buy = uuid(4),
  sale = uuid(5)
const path = '/portfolios/' + pid + '/holdings',
  splits = '/instruments/' + iid + '/splits'
const instrument = {
  id: iid,
  symbol: 'MIX',
  exchangeCode: 'TEST',
  name: 'Holdings fixture',
  type: 'Etf',
  isin: null,
  currencyCode: 'USD',
}
const totals = {
  grossDifferenceUsd: '-10',
  grossDifferenceUah: '-550',
  expensesUsd: '2',
  expensesUah: '85',
  profitUsd: '-12',
  profitUah: '-635',
}
const lot = {
  purchaseTradeId: buy,
  exchangeRateId: uuid(6),
  quantity: '0.0000000000000000000000000001',
  purchaseCostUsd: '1',
  purchaseCostUah: '40',
  purchaseFeeUsd: '0',
  purchaseFeeUah: '0',
}
const match = {
  ...lot,
  saleTradeId: sale,
  purchaseRateId: uuid(6),
  saleRateId: uuid(7),
  saleProceedsUsd: '90',
  saleProceedsUah: '3450',
  purchaseCostUsd: '100',
  purchaseCostUah: '4000',
  purchaseFeeUsd: '1',
  purchaseFeeUah: '40',
  saleFeeUsd: '1',
  saleFeeUah: '45',
  profitUsd: '-12',
  profitUah: '-635',
  quantity: '1',
}
const ready = {
  instrument,
  quantity: lot.quantity,
  status: 'Complete',
  splitIds: [sid],
  rateBlockers: [],
  realizedTotals: totals,
  openLots: [lot],
  realizedMatches: [match],
}
const pending = {
  instrument: { ...instrument, id: uuid(8), symbol: 'PEND' },
  quantity: '100',
  status: 'PendingRates',
  splitIds: [],
  rateBlockers: [{ tradeId: uuid(9), status: 'LinkedUnverified' }],
  realizedTotals: null,
  openLots: null,
  realizedMatches: null,
}
const result = {
  portfolioId: pid,
  asOfUtc: '2025-05-01T00:00:00Z',
  calculationVersion: 'fifo-uah-v2-remaining-cost',
  isComplete: false,
  isTaxReady: false,
  positions: [ready, pending],
  realizedTotals: null,
}
const split = {
  id: sid,
  instrumentId: iid,
  fifoOrderId: sid,
  effectiveAtUtc: '2025-01-02T12:00:00Z',
  effectiveAtOriginal: null,
  numerator: '2',
  denominator: '1',
  sourceReference: null,
  recordedByAccountId: null,
  recordedAtUtc: null,
  previousSplitId: null,
  correctionReason: null,
  isSuperseded: false,
}
let account = testAccount
test.beforeEach(async ({ page }) => {
  account = testAccount
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: account }))
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'test-csrf' } }),
  )
  await page.route('**/api/portfolios/' + pid, (r) =>
    r.fulfill({
      json: {
        id: pid,
        name: 'Historical portfolio',
        baseCurrencyCode: 'USD',
        isArchived: true,
        createdAtUtc: '2025-01-01T12:00:00Z',
      },
    }),
  )
  await page.route('**/api' + path, (r) => r.fulfill({ json: result }))
  await page.route('**/api/instruments/' + iid, (r) =>
    r.fulfill({ json: instrument }),
  )
  await page.route('**/api' + splits + '/' + sid, (r) =>
    r.fulfill({ json: split }),
  )
})
test('holdings and split forms fit all locales and expose financial tables to assistive technology', async ({
  page,
}, info) => {
  test.slow()
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  for (const language of ['en', 'uk', 'ru'] as const) {
    const t = resources[language].translation
    account = testAccount
    await page.goto(path)
    await page.locator('#language').selectOption(language)
    await expect(
      page.getByRole('heading', { name: t['hs.portfolioTotals'] }),
    ).toBeVisible()
    await expect(page.getByText(t['hs.totalPending'])).toBeVisible()
    await page.getByText(t['hs.lots'] + ' (1)').click()
    await page.getByText(t['hs.matches'] + ' (1)').click()
    const section = page.locator('.ledger-position').first()
    await expect(
      section
        .getByRole('table', { name: t['hs.positionTotals'] })
        .getByRole('row', { name: /-635/ }),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: new RegExp(t['tr.LinkedUnverified']) }),
    ).toHaveAttribute('href', '/portfolios/' + pid + '/trades/' + uuid(9))
    for (const screen of ['holdings', 'editor']) {
      if (screen === 'editor') {
        account = testAdmin
        await page.goto(splits + '/new')
        await expect(page.getByLabel(t['hs.effective'])).toBeVisible()
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      expect(
        (
          await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
            .analyze()
        ).violations,
      ).toEqual([])
      if (language === 'uk')
        await page.screenshot({
          path: info.outputPath(screen + '.png'),
          fullPage: true,
        })
    }
  }
})
test('cutoffs retain the literal offset and recover from a malformed link and empty results', async ({
  page,
}) => {
  const time = '2025-01-01T00:00:00+02:00'
  const cutoffs: string[] = []
  await page.route('**/api' + path + '?*', (r) => {
    cutoffs.push(new URL(r.request().url()).searchParams.get('asOf') ?? '')
    return r.fulfill({
      json: {
        ...result,
        isComplete: true,
        positions: [],
        realizedTotals: Object.fromEntries(
          Object.keys(totals).map((k) => [k, '0']),
        ),
      },
    })
  })
  await page.goto(path + '?asOf=invalid')
  await expect(page.getByRole('alert')).toContainText('explicit UTC offset')
  await page.getByLabel('Holdings as of (optional)').fill(time)
  await page.getByRole('button', { name: 'Show holdings', exact: true }).click()
  await expect(page.getByText('No trades through this cutoff.')).toBeVisible()
  expect([...new Set(cutoffs)]).toEqual([time])
  await page.getByRole('button', { name: 'Show current holdings' }).click()
  await expect(page.getByText(/Portfolio totals are pending/)).toBeVisible()
})
test('legacy corrections require source time and explicit review before writing', async ({
  page,
}) => {
  account = testAdmin
  let writes = 0
  await page.route('**/api' + splits + '/' + sid + '/corrections', (r) => {
    expect(r.request().headers()['x-csrf-token']).toBe('test-csrf')
    expect(r.request().postDataJSON()).toEqual({
      replacement: {
        effectiveAt: '2025-01-02T12:00:00Z',
        sourceReference: 'https://example.test/issuer',
        numerator: '1',
        denominator: '3',
      },
      reason: 'Issuer revision',
    })
    writes++
    return r.fulfill({ status: 409, json: { code: 'InvalidLedger' } })
  })
  await page.goto(splits + '/' + sid)
  await expect(page.getByText('Unrecorded', { exact: true })).toHaveCount(3)
  await page.getByRole('link', { name: 'Correct split' }).click()
  await expect(page.getByLabel('Original effective timestamp')).toHaveValue('')
  await page
    .getByLabel('Original effective timestamp')
    .fill('2025-01-02T12:00:00Z')
  await page.getByLabel('New units').fill('1.00')
  await page.getByLabel('Source reference').fill('https://example.test/issuer')
  await page.getByLabel('Reason for correction').fill('Issuer revision')
  await page.getByRole('button', { name: 'Review split' }).click()
  await expect(page.getByRole('alert')).toContainText(
    'different positive amounts',
  )
  await page.getByLabel('New units').fill('1')
  await page.getByLabel('For this many old units').fill('3')
  await page.getByRole('button', { name: 'Review split' }).click()
  await expect(
    page.getByText('https://example.test/issuer', { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'https://example.test/issuer' }),
  ).toHaveCount(0)
  expect(writes).toBe(0)
  await page.getByRole('button', { name: 'Edit details' }).click()
  await expect(page.getByLabel('New units')).toHaveValue('1')
  await page.getByRole('button', { name: 'Review split' }).click()
  await page.getByRole('button', { name: 'Confirm split correction' }).click()
  await expect(page.getByRole('alert')).toContainText(
    'ledger cannot be calculated',
  )
  expect(writes).toBe(1)
})
