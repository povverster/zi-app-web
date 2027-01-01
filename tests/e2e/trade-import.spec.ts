import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'

const portfolio = {
  id: '00000000-0000-4000-8000-000000000011',
  name: 'Invented portfolio with a rather long name',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id + '/trades/import'
const trade = (number: string | null, change = {}) => ({
  id: 'trade-' + number,
  symbol: 'DEMO',
  side: 'Buy',
  executedAtUtc: '2025-01-15T14:30:05Z',
  quantity: '2.5',
  unitPriceUsd: '1234.5678',
  feeUsd: '1.02',
  brokerTransactionId: number,
  ...change,
})
const ready = {
  version: 'ABC',
  firstTradeAtUtc: '2025-01-15T14:30:05Z',
  lastTradeAtUtc: '2025-06-30T14:30:05Z',
  currencyExchanges: 3,
  missingAssets: [],
  unsupportedTickers: [],
  added: [trade('1000000001', { id: null }), trade('1000000002')],
  updated: [
    {
      current: trade('1000000003'),
      file: trade('1000000003', {
        feeUsd: '3',
        executedAtUtc: '2025-01-15T15:30:05Z',
      }),
    },
  ],
  keptCorrections: [
    { current: trade('1000000004', { quantity: '3' }), file: trade('4') },
  ],
  unchanged: 120,
  notInFile: [
    trade(null, { symbol: 'BRK.B', executedAtUtc: '2024-05-06T14:00:00Z' }),
    trade('1000000005', { side: 'Sell' }),
  ],
  oversold: [],
  oversoldAfterReplacement: [],
}
const states = {
  ready,
  oversold: {
    ...ready,
    oversold: ['DEMO'],
    oversoldAfterReplacement: ['DEMO', 'BRK.B'],
  },
  missing: {
    ...ready,
    missingAssets: ['AAA', 'BRK.B'],
    unsupportedTickers: ['FAKE.EU'],
    added: [],
    updated: [],
    keptCorrections: [],
    notInFile: [],
  },
}
test('the trade import fits every language and screen and stays accessible', async ({
  page,
}, info) => {
  test.slow()
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  let state: keyof typeof states = 'ready'
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'test-csrf' } }),
  )
  await page.route('**/api/portfolios/' + portfolio.id, (r) =>
    r.fulfill({ json: portfolio }),
  )
  await page.route('**/api' + base + '/preview', (r) =>
    r.fulfill({ json: states[state] }),
  )
  await page.route('**/api' + base, (r) =>
    r.fulfill({ json: { added: 2, updated: 2, deleted: 2 } }),
  )
  const rates = base.replace('import', 'exchange-rates')
  await page.route('**/api' + rates + '/pending', (r) =>
    r.fulfill({ json: { pending: 124 } }),
  )
  await page.route('**/api' + rates + '/resolve-pending', (r) => {
    const first = r.request().postDataJSON().after === null
    return r.fulfill({
      json: {
        resolved: first ? 100 : 22,
        pending: first ? 24 : 2,
        nextAfter: first ? '2025-03-01' : null,
        missingDates: first ? [] : ['2025-06-29', '2025-06-30'],
      },
    })
  })
  async function verify(name: string) {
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
    await page.screenshot({
      path: info.outputPath(name + '.png'),
      fullPage: true,
    })
  }
  for (const language of ['en', 'uk', 'ru'] as const) {
    const t = resources[language].translation
    await page.goto(base)
    await page.locator('#language').selectOption(language)
    await expect(
      page.getByRole('heading', { name: t['ti.title'] }),
    ).toBeVisible()
    await expect(page).toHaveTitle(t['ti.title'] + ' · ZiApp')
    async function check(next: keyof typeof states) {
      state = next
      await page.getByLabel(t['ti.file']).setInputFiles({
        name: 'Trades.xlsx',
        mimeType: 'application/octet-stream',
        buffer: Buffer.from('stub'),
      })
      await page.getByRole('button', { name: t['ti.check'] }).click()
      await expect(page.getByRole('status')).toBeVisible()
    }
    await check('missing')
    await expect(page.getByRole('status')).toHaveText(t['ti.stopped'])
    await verify(language + '-missing')
    await check('oversold')
    await expect(page.getByRole('alert')).toHaveCount(2)
    await verify(language + '-oversold')
    await check('ready')
    await expect(
      page.getByRole('button', {
        name: t['ti.import'].replace('{{total}}', '3'),
      }),
    ).toBeEnabled()
    const zone = page.getByRole('region', { name: t['acct.danger'] })
    await zone.getByRole('button', { name: t['ti.replace'] }).click()
    const submit = zone.getByRole('button', { name: t['ti.replace'] })
    await expect(submit).toBeDisabled()
    await verify(language + '-replace')
    await zone.getByRole('textbox').fill(portfolio.name)
    await submit.click()
    await expect(page.getByRole('status')).toHaveText(
      t['ti.saved'].replace(/\{\{\w+\}\}/g, '2'),
    )
    const getRates = page.getByRole('button', { name: t['nr.start'] })
    await expect(getRates).toBeVisible()
    await verify(language + '-saved')
    await getRates.click()
    await expect(page.getByRole('status').last()).toHaveText(
      t['nr.added'].replace('{{added}}', '122'),
    )
    await expect(getRates).toHaveCount(0)
    await verify(language + '-rates')
  }
})
