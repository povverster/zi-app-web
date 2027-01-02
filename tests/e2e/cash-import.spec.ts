import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'
import { expectAlternatingRows } from './rows'

const portfolio = {
  id: '00000000-0000-4000-8000-000000000011',
  name: 'Invented portfolio with a rather long name',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const instrumentId = '00000000-0000-4000-8000-000000000021'
const base = '/portfolios/' + portfolio.id
const api = '**/api' + base + '/performance/cash'
const row = (kind: string, amountUsd: string, change = {}) => ({
  kind,
  symbol: null,
  effectiveAtUtc: '2025-01-15T14:30:05Z',
  amountUsd,
  deductedUsd: '0',
  brokerOperationIds: '1000000001',
  ...change,
})
const balance = {
  openingAtUtc: '2025-01-01T09:59:59Z',
  openingUsd: '0',
  cashUsd: '12345.67',
  negativeOn: null,
}
const ready = {
  version: 'ABC',
  lastOperationAtUtc: '2025-12-24T14:30:00Z',
  knownThroughUtc: '2025-12-31T23:59:59Z' as string | null,
  missingAssets: [],
  unsupportedTickers: [],
  unsupportedOperations: [],
  totals: {
    deposits: '19876.54',
    depositFees: '301.2',
    dividends: '543.21',
    withheldTax: '76.5',
    otherFees: '0.04',
  },
  unconvertedEur: '100.5',
  beforeOpening: 2,
  added: [
    row('Deposit', '1234.56', {
      deductedUsd: '24.69',
      brokerOperationIds: '1000000001 1000000002 1000000003',
    }),
    row('NetDividend', '17', { symbol: 'BRK.B', deductedUsd: '3' }),
    row('NetDividend', '3', { symbol: 'DEMO', deductedUsd: '-3' }),
  ],
  updated: [
    {
      current: row('Deposit', '5', { brokerOperationIds: null }),
      file: row('Deposit', '5', { deductedUsd: '0.1' }),
    },
  ],
  unchanged: 120,
  notInFile: [
    row('Withdrawal', '40', { brokerOperationIds: null }),
    row('NetDividend', '-4', { symbol: 'DEMO' }),
  ],
  balance,
  balanceAfterReplacement: { ...balance, cashUsd: '12385.67' },
  canImport: true,
  canReplace: true,
}
const wrong = { ...balance, cashUsd: '-250.1', negativeOn: '2025-08-04' }
const states = {
  ready,
  negative: { ...ready, balance: wrong, balanceAfterReplacement: wrong },
  stopped: {
    ...ready,
    missingAssets: ['AAA', 'BRK.B'],
    unsupportedTickers: ['FAKE.EU'],
    unsupportedOperations: ['Bank transfer (−USD)'],
    balance: null,
    balanceAfterReplacement: null,
  },
}
test('the cash import fits every language and screen and stays accessible', async ({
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
  await page.route('**/api' + base, (r) => r.fulfill({ json: portfolio }))
  await page.route(api, (r) =>
    r.fulfill({
      json: {
        revision: 1,
        openingAtUtc: balance.openingAtUtc,
        openingUsd: '0',
        flowsConfirmedThroughUtc: null,
        dividendsConfirmedThroughUtc: null,
        movements: [...ready.added, ...ready.notInFile].map((movement) => ({
          ...movement,
          effectiveAtOriginal: movement.effectiveAtUtc,
          instrumentId: movement.symbol && instrumentId,
        })),
      },
    }),
  )
  await page.route('**/api' + base + '/dividends/exchange-rates/pending', (r) =>
    r.fulfill({ json: { pending: 3 } }),
  )
  await page.route(api + '/import/preview', (r) =>
    r.fulfill({ json: states[state] }),
  )
  await page.route(api + '/import', (r) =>
    r.fulfill({
      json: { added: 2, updated: 2, deleted: 2, cashUsd: '12385.67' },
    }),
  )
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
    await page.getByRole('link', { name: t['pf.importCash'] }).click()
    await expect(
      page.getByRole('heading', { name: t['ci.title'] }),
    ).toBeVisible()
    await expect(page).toHaveTitle(t['ci.title'] + ' · ZiApp')
    async function check(next: keyof typeof states) {
      state = next
      for (const name of ['ci.file', 'ti.file'] as const)
        await page.getByLabel(t[name]).setInputFiles({
          name: name + '.xlsx',
          mimeType: 'application/octet-stream',
          buffer: Buffer.from('stub'),
        })
      await page.getByRole('button', { name: t['ci.check'] }).click()
      await expect(page.getByRole('status')).toBeVisible()
    }
    await check('stopped')
    await expect(page.getByRole('status')).toHaveText(t['ci.stopped'])
    await verify(language + '-stopped')
    await check('negative')
    await expect(page.getByRole('alert')).toHaveCount(2)
    await check('ready')
    await page
      .getByText(t['ci.added'].replace('{{total}}', '3'), { exact: true })
      .click()
    await expectAlternatingRows(
      page.locator('.trade-list').first().getByRole('listitem'),
    )
    const zone = page.getByRole('region', { name: t['acct.danger'] })
    await zone.getByRole('button', { name: t['ci.replace'] }).click()
    const submit = zone.getByRole('button', { name: t['ci.replace'] })
    await expect(submit).toBeDisabled()
    await verify(language + '-replace')
    await zone.getByRole('textbox').fill(portfolio.name)
    await submit.click()
    await expect(page.getByRole('status')).toHaveText(
      t['ti.saved'].replace(/\{\{\w+\}\}/g, '2'),
    )
    await verify(language + '-saved')

    await page.goto(base + '/performance')
    await page.getByRole('button', { name: t['perf.statement'] }).click()
    await page.getByText(t['perf.imported'].replace('{{total}}', '4')).click()
    await expect(
      page.getByRole('button', { name: t['perf.removeImported'] }),
    ).toBeVisible()
    await verify(language + '-statement')
  }
})
