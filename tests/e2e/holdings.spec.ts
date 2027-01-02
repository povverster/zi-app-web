import AxeBuilder from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import { testAccount, testAdmin } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'
import { expectAlternatingRows, expectRowsStandOut } from './rows'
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
const trade = (id: string, side: string) => ({
  id,
  side,
  executedAtUtc: '2025-01-03T14:30:00Z',
  executedAtOriginal: null,
  rateToUah: '40.1234',
})
const ready = {
  instrument,
  quantity: lot.quantity,
  status: 'Complete',
  splits: [
    {
      id: sid,
      effectiveAtUtc: '2025-01-02T12:00:00Z',
      effectiveAtOriginal: null,
      numerator: '2',
      denominator: '1',
    },
  ],
  trades: [trade(buy, 'Buy'), trade(sale, 'Sell')],
  rateBlockers: [],
  realizedTotals: totals,
  openLots: [lot],
  realizedMatches: [match],
}
const pending = {
  instrument: {
    ...instrument,
    id: uuid(8),
    symbol: 'PEND',
    name: 'Invented Artificial Research & Technology ETF',
  },
  quantity: '100',
  status: 'PendingRates',
  splits: [],
  trades: [trade(uuid(9), 'Buy')],
  rateBlockers: [{ tradeId: uuid(9), status: 'LinkedUnverified' }],
  realizedTotals: null,
  openLots: null,
  realizedMatches: null,
}
const sold = {
  ...ready,
  instrument: { ...instrument, id: uuid(10), symbol: 'SOLD' },
  quantity: '0',
  splits: [],
  openLots: [],
}
const result = {
  portfolioId: pid,
  asOfUtc: '2025-05-01T00:00:00Z',
  calculationVersion: 'fifo-uah-v2-remaining-cost',
  isComplete: false,
  isTaxReady: false,
  positions: [ready, pending, sold],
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
    await page.getByRole('tab', { name: t['hs.portfolioTotals'] }).click()
    await expect(page.getByText(t['hs.totalPending'])).toBeVisible()
    const positions = page.locator('.positions > details')
    await page
      .getByRole('tab', { name: t['hs.sold'].replace('{{total}}', '1') })
      .click()
    await expect(positions).toHaveCount(1)
    await page
      .getByRole('tab', { name: t['hs.held'].replace('{{total}}', '2') })
      .click()
    await expect(positions).toHaveCount(2)
    // Names start at the same place, whatever the length of the symbol. With less room they are under the symbol.
    const cells = () =>
      page.locator('.positions summary').evaluateAll((lines) =>
        lines.map((line) => {
          const [symbol, name] = [
            ...line.querySelectorAll(':scope > :not(svg)'),
          ].map((cell) => cell.getBoundingClientRect())
          return {
            column: Math.round(name!.x - symbol!.x),
            under: name!.y >= symbol!.bottom,
            oneLine: name!.height < 30,
            roomy: name!.width > 110,
          }
        }),
      )
    const under = { column: 0, under: true, oneLine: true, roomy: true }
    if (info.project.name.includes('mobile'))
      expect(await cells()).toEqual([under, { ...under, oneLine: false }])
    else {
      const [first, second] = await cells()
      expect(first).toEqual(second)
      expect(first).toMatchObject({ under: false, oneLine: true, roomy: true })
      const size = page.viewportSize()!
      for (const width of [1024, 790]) {
        await page.setViewportSize({ ...size, width })
        expect(await cells()).toEqual([under, under])
      }
      await page.setViewportSize(size)
    }
    await expectAlternatingRows(positions.locator('summary'))
    await expectRowsStandOut(positions.locator('summary'))
    await positions.last().locator('summary').click()
    const section = positions.first()
    await section.locator('summary').click()
    for (const name of [t['hs.lots'], t['hs.matches']])
      await expect(section.getByRole('table', { name })).toBeVisible()
    await expect(
      section
        .getByRole('table', { name: t['hs.positionTotals'] })
        .getByRole('row', { name: language === 'en' ? /-635\.00/ : /-635,00/ }),
    ).toBeVisible()
    await expect(
      page
        .getByRole('listitem')
        .filter({ hasText: t['tr.LinkedUnverified'] })
        .getByRole('link'),
    ).toHaveAttribute('href', '/portfolios/' + pid + '/trades/' + uuid(9))
    for (const screen of ['holdings', 'editor']) {
      if (screen === 'editor') {
        account = testAdmin
        await page.goto(splits + '/new')
        await expect(page.getByLabel(t['hs.splitDate'])).toBeVisible()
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
test('the date covers the whole day, stays in the link and recovers from a malformed link', async ({
  page,
}) => {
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
  await expect(page.getByRole('alert')).toHaveText('Choose a valid date.')
  await page.getByLabel('Date (optional)').fill('2025-01-01')
  await page.getByRole('button', { name: 'Show holdings', exact: true }).click()
  await expect(
    page.getByText('There are no trades up to this date.'),
  ).toBeVisible()
  expect([...new Set(cutoffs)]).toEqual(['2025-01-01T23:59:59.999999Z'])
  expect(new URL(page.url()).search).toBe('?asOf=2025-01-01')
  await page.getByRole('button', { name: 'Show current holdings' }).click()
  await page.getByRole('tab', { name: 'Realized results' }).click()
  await expect(page.getByText(/Portfolio totals are pending/)).toBeVisible()
})
test('a correction suggests the recorded day, adds the New York time and needs a review before writing', async ({
  page,
}) => {
  account = testAdmin
  let writes = 0
  await page.route('**/api' + splits + '/' + sid + '/corrections', (r) => {
    expect(r.request().headers()['x-csrf-token']).toBe('test-csrf')
    expect(r.request().postDataJSON()).toEqual({
      replacement: {
        effectiveAt: '2025-01-03T00:00:00-05:00',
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
  const day = page.getByLabel('Split date')
  await expect(day).toHaveValue('2025-01-02')
  await day.fill('2025-01-03')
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
  await expect(page.getByText('Jan 3, 2025 00:00')).toBeVisible()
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
