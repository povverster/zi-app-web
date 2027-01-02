import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'

const owner = '019a0000-0000-7000-8000-000000000011'
const instrument = '019a0000-0000-7000-8000-000000000012'
const id = '019a0000-0000-7000-8000-000000000013'
const base = '/portfolios/' + owner + '/trades'
const portfolio = {
  id: owner,
  name: 'Broker portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const security = {
  id: instrument,
  symbol: 'SAMPLE',
  name: 'Sample fund',
  type: 'Etf',
  currencyCode: 'USD',
  isin: null,
}
const original = '2025-12-31T23:50:00.123456-05:00'
const trade = {
  id,
  portfolioId: owner,
  fifoOrderId: id,
  instrumentId: instrument,
  executedAtOriginal: original,
  executedAtUtc: '2026-01-01T04:50:00.123456Z',
  side: 'Buy',
  quantity: '1.000000000001',
  unitPriceUsd: '25.25',
  feeUsd: '0',
  brokerTransactionId: null,
  isSuperseded: false,
  rateStatus: 'Pending',
}
const pending = {
  tradeId: id,
  status: 'Pending',
  selectedDate: null,
  policyVersion: null,
  resolvedByAccountId: null,
  resolvedAtUtc: null,
  rate: null,
  isTaxReady: false,
}
const resolved = {
  ...pending,
  status: 'Resolved',
  selectedDate: '2025-12-31',
  policyVersion: 'broker-date-v1',
  resolvedByAccountId: owner,
  resolvedAtUtc: '2026-01-02T12:00:00Z',
  rate: {
    rateToUah: '41.123456789',
    effectiveDate: '2025-12-31',
    calculationDate: '2025-12-30',
    retrievedAtUtc: '2026-01-02T12:00:00Z',
    source: 'NBU-ExchangeSite-v1',
    sourceUrl: 'https://bank.gov.ua/test',
    attributionUrl: 'https://bank.gov.ua/ua/open-data',
    responseSha256: 'a'.repeat(64),
  },
}
const result = (items: unknown[], page = 1, totalCount = items.length) => ({
  items,
  page,
  pageSize: 20,
  totalCount,
})
test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'browser-fixture' } }),
  )
  await page.route('**/api/portfolios/' + owner, (r) =>
    r.fulfill({ json: portfolio }),
  )
  await page.route('**/api' + base + '/' + id, (r) =>
    r.fulfill({ json: trade }),
  )
  await page.route('**/api' + base + '/' + id + '/exchange-rate', (r) =>
    r.fulfill({ json: pending }),
  )
  await page.route('**/api' + base + '/exchange-rates/pending', (r) =>
    r.fulfill({ json: { pending: 0 } }),
  )
  await page.route('**/api/instruments/' + instrument, (r) =>
    r.fulfill({ json: security }),
  )
  await page.route('**/api/instruments?*', (r) =>
    r.fulfill({ json: result([security]) }),
  )
})
test('manual trade forms and details fit all locales with accessible labels', async ({
  page,
}, info) => {
  test.slow()
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  for (const locale of ['en', 'uk', 'ru'] as const) {
    const t = resources[locale].translation
    await page.goto(base + '/new')
    await page.locator('#language').selectOption(locale)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t['tr.new'],
    )
    await expect(page.getByRole('button', { name: /SAMPLE/ })).toBeVisible()
    await expect(
      page.getByRole('button', { name: t['tr.addInstrument'] }),
    ).toHaveCount(0)
    for (const screen of ['new', 'details']) {
      if (screen === 'details') {
        await page.goto(base + '/' + id)
        await expect(
          page.getByText(t['tr.Pending'], { exact: true }),
        ).toBeVisible()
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
      if (locale === 'uk')
        await page.screenshot({
          path: info.outputPath('trade-' + screen + '.png'),
          fullPage: true,
        })
    }
  }
})
test('rate resolution is explicit, uses CSRF and shows exact-date provenance after a missing-rate retry', async ({
  page,
}) => {
  let writes = 0
  await page.route(
    '**/api' + base + '/' + id + '/exchange-rate/resolve',
    async (r) => {
      expect(r.request().method()).toBe('POST')
      expect(r.request().postData()).toBeNull()
      expect(r.request().headers()['x-csrf-token']).toBe('browser-fixture')
      writes++
      await r.fulfill(
        writes === 1
          ? { status: 404, json: { code: 'RateMissing' } }
          : { json: resolved },
      )
    },
  )
  await page.goto(base + '/' + id)
  const resolve = page.getByRole('button', {
    name: 'Resolve rate for broker date',
  })
  await expect(resolve).toBeVisible()
  await expect(
    page.getByText('Dec 31, 2025 23:50 (New York)', { exact: true }),
  ).toBeVisible()
  expect(writes).toBe(0)
  await resolve.click()
  await expect(page.getByRole('alert')).toContainText('exact date')
  await expect(page.getByText('Rate pending')).toBeVisible()
  await resolve.click()
  await expect(page.getByText('1 USD = 41.123456789 UAH')).toBeVisible()
  await expect(page.getByText('2025-12-31', { exact: true })).toHaveCount(2)
  await expect(
    page.getByRole('link', { name: 'National Bank of Ukraine open data' }),
  ).toHaveAttribute('href', 'https://bank.gov.ua/ua/open-data')
  await expect(resolve).toHaveCount(0)
  expect(writes).toBe(2)
})
test('historical records show stored UTC and unverified rate; a correction starts with the stored time', async ({
  page,
}) => {
  await page.route('**/api' + base + '/' + id, (r) =>
    r.fulfill({
      json: {
        ...trade,
        executedAtOriginal: null,
        rateStatus: 'LinkedUnverified',
      },
    }),
  )
  await page.route('**/api' + base + '/' + id + '/exchange-rate', (r) =>
    r.fulfill({
      json: {
        ...pending,
        status: 'LinkedUnverified',
        rate: {
          ...resolved.rate,
          source: 'Legacy',
          sourceUrl: null,
          attributionUrl: null,
        },
      },
    }),
  )
  await page.goto(base + '/' + id)
  await expect(page.getByText('Stored date and time')).toBeVisible()
  await expect(page.getByText('Jan 1, 2026 04:50 (UTC)')).toBeVisible()
  await expect(page.getByText('Linked rate · unverified')).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Resolve rate for broker date' }),
  ).toHaveCount(0)
  await page.getByRole('link', { name: 'Correct trade' }).click()
  await expect(page.getByLabel('Date', { exact: true })).toHaveValue(
    '2026-01-01',
  )
  await expect(page.getByLabel('Time', { exact: true })).toHaveValue('04:50')
  await expect(page.getByLabel('Time zone')).toHaveValue('UTC')
})
test('a correction keeps the recorded time unless it is changed', async ({
  page,
}) => {
  const sent: string[] = []
  await page.route('**/api' + base + '/' + id, (r) =>
    r.fulfill({ json: trade }),
  )
  await page.route('**/api/instruments/' + instrument, (r) =>
    r.fulfill({ json: security }),
  )
  await page.route('**/api' + base + '/' + id + '/corrections', (r) => {
    sent.push(r.request().postDataJSON().replacement.executedAt)
    return r.fulfill({ status: 409, json: {} })
  })
  await page.goto(base + '/' + id + '/correct')
  await page.getByLabel('Unit price (USD)').fill('26')
  await page.getByLabel('Reason for correction').fill('Invented reason')
  const save = page.getByRole('button', { name: 'Save correction' })
  await save.click()
  await expect.poll(() => sent).toEqual([original])
  await expect(save).toBeEnabled()
  await page.getByLabel('Time', { exact: true }).fill('10:15')
  await page.getByLabel('Time zone').selectOption('Kyiv')
  await save.click()
  await expect.poll(() => sent).toEqual([original, '2025-12-31T10:15:00+02:00'])
})
test('catalog search and pagination preserve exact form input through validation and submission', async ({
  page,
}) => {
  let search = ''
  await page.route('**/api/instruments?*', (r) => {
    const q = new URL(r.request().url()).searchParams
    search = q.get('search') ?? ''
    const n = Number(q.get('page'))
    return r.fulfill({ json: result(n === 2 ? [security] : [], n, 21) })
  })
  await page.goto(base + '/new')
  await page.getByLabel('Symbol or name').fill('S&P')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await page.getByRole('button', { name: 'Next page' }).click()
  await page.getByRole('button', { name: /SAMPLE/ }).click()
  expect(search).toBe('S&P')
  const time = page.getByLabel('Time', { exact: true })
  await expect(page.getByLabel('Time zone')).toHaveValue('Europe/Kyiv')
  await page.getByLabel('Date', { exact: true }).fill('2999-12-31')
  await time.fill('23:50')
  await page.getByLabel('Quantity', { exact: true }).fill('1e3')
  await page.getByLabel('Unit price (USD)').fill('25.250000000001')
  await page.getByRole('button', { name: 'Save trade' }).click()
  await expect(page.getByRole('alert')).toContainText('not in the future')
  await expect(time).toBeFocused()
  await expect(time).toHaveAccessibleDescription(/not in the future/)
  await page.getByLabel('Date', { exact: true }).fill('2025-12-31')
  await expect(page.getByRole('alert')).toBeHidden()
  await page.getByLabel('Time zone').selectOption('New York')
  await page.getByRole('button', { name: 'Save trade' }).click()
  await expect(page.getByRole('alert')).toContainText('12 decimal places')
  await expect(page.getByLabel('Quantity', { exact: true })).toBeFocused()
  await page
    .getByLabel('Quantity', { exact: true })
    .fill('9007199254740993.000000000001')
  await page.route('**/api' + base, (r) => {
    expect(r.request().postDataJSON()).toEqual({
      instrumentId: instrument,
      side: 'Buy',
      executedAt: '2025-12-31T23:50:00-05:00',
      quantity: '9007199254740993.000000000001',
      unitPriceUsd: '25.250000000001',
      feeUsd: '0',
      brokerTransactionId: null,
    })
    return r.fulfill({ status: 201, json: trade })
  })
  await page.getByRole('button', { name: 'Save trade' }).click()
  await expect(
    page.getByRole('heading', { name: 'Trade details' }),
  ).toBeVisible()
})
