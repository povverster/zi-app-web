import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'
import { calendarPeriods, checkPeriodMenu } from './period-menu'
import { expectAlternatingRows } from './rows'
import { expectSteady } from './steady'

const portfolio = {
  id: '00000000-0000-4000-8000-000000000012',
  name: 'Invented portfolio with a rather long name',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id
// Invented figures with amounts that are longer than usual.
const money = {
  receivedUsd: '123456.78',
  withheldUsd: '18518.5',
  beforeTaxUsd: '141975.28',
  beforeTaxUah: '6317914.157528',
}
const filled = {
  knownFrom: '2023-02-01',
  knownThrough: '2025-12-20',
  periods: calendarPeriods([2025, 2024, 2023]),
  total: money,
  years: [2025, 2024, 2023].map((year) => ({ year, ...money })),
  assets: [
    {
      symbol: 'LONGNAME',
      name: 'Invented International Dividend Growth Equity Fund UCITS',
      ...money,
    },
    { symbol: 'AB', name: 'Invented Company', ...money },
    { symbol: null, name: null, ...money },
  ],
  payments: Array.from({ length: 24 }, (_, i) => ({
    date: `${2025 - Math.floor(i / 12)}-${String(12 - (i % 12)).padStart(2, '0')}-20`,
    symbol: i % 3 ? 'LONGNAME' : 'AB',
    receivedUsd: ['12.34', '-1234.56', '0.45'][i % 3]!,
    withheldUsd: ['1.85', '-185.18', '-0.45'][i % 3]!,
    beforeTaxUsd: ['14.19', '-1419.74', '0'][i % 3]!,
    rateToUah: ['44.5001', '44.5001', null][i % 3]!,
    beforeTaxUah: ['631.456419', '-63178.571974', '0'][i % 3]!,
  })),
  // From January 2024 to December 2025.
  bars: Array.from({ length: 24 }, (_, i) => ({
    from: new Date(Date.UTC(2024, i, 1)).toISOString().slice(0, 10),
    to: new Date(Date.UTC(2024, i + 1, 0)).toISOString().slice(0, 10),
    receivedUsd: ['12.34', '310.5', '0', '145.02', '-60.2'][i % 5]!,
  })),
}
const empty = {
  knownFrom: null,
  knownThrough: null,
  periods: [],
  total: {
    receivedUsd: '0',
    withheldUsd: '0',
    beforeTaxUsd: '0',
    beforeTaxUah: '0',
  },
  years: [],
  assets: [],
  payments: [],
  bars: [],
}

for (const language of ['en', 'uk', 'ru'] as const)
  test(
    'dividends fit every screen and stay accessible: ' + language,
    async ({ page }, info) => {
      test.slow()
      if (info.project.name.includes('mobile'))
        await page.setViewportSize({ width: 320, height: 800 })
      await page.clock.setFixedTime(new Date('2025-12-31T12:00:00Z'))
      let data: unknown = empty
      await page.route('**/api/auth/me', (r) =>
        r.fulfill({ json: testAccount }),
      )
      await page.route('**/api' + base, (r) => r.fulfill({ json: portfolio }))
      await page.route('**/api' + base + '/dividends**', (r) =>
        r.fulfill({ json: data }),
      )
      await page.route(
        '**/api' + base + '/dividends/exchange-rates/pending',
        (r) => r.fulfill({ json: { pending: data === empty ? 0 : 97 } }),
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
      const t = resources[language].translation
      data = empty
      await page.goto(base + '/dividends')
      await page.locator('#language').selectOption(language)
      await expect(page.getByText(t['dv.none'])).toBeVisible()
      await verify(language + '-empty')

      data = filled
      await page.reload()
      const button = (name: string) =>
        page.getByRole('button', { name, exact: true })
      await button(t['rp.period'] + ' 2025').click()
      await button(t['pd.all']).click()
      await expect(
        page.getByRole('heading', { name: t['dv.all'] }),
      ).toBeVisible()
      await expect(page).toHaveURL(/\?period=all$/)
      await expect(page).toHaveTitle(t['dv.title'] + ' · ZiApp')
      await verify(language + '-dividends')
      const bars = page.getByRole('slider', { name: t['dv.bars'] })
      await bars.press('Home')
      await bars.press('ArrowRight')
      await expect(page.locator('.chart figcaption')).toContainText(/310[.,]50/)
      await bars.blur()
      await expectSteady(page, bars)
      const tab = (key: 'dv.assets' | 'dv.payments') =>
        page.getByRole('tab', { name: t[key].replace(/\{\{.*/, '') }).click()
      await tab('dv.assets')
      await verify(language + '-assets')
      await tab('dv.payments')
      await expectAlternatingRows(page.locator('.dividend-table tbody tr'))
      await verify(language + '-payments')
      if (info.project.name.includes('mobile')) {
        // The amounts move sideways under the date, which stays in view.
        const table = page.locator('.dividend-table').last()
        await expect(page.getByText(t['dv.scroll'])).toBeVisible()
        const date = table.getByRole('rowheader').first()
        await date.scrollIntoViewIfNeeded()
        const before = await date.boundingBox()
        await table.evaluate((area) => area.scrollTo({ left: 1000 }))
        await expect(
          table.getByRole('row').nth(1).getByRole('cell').last(),
        ).toBeInViewport()
        expect((await date.boundingBox())!.x).toBeCloseTo(before!.x, 0)
        await table.screenshot({
          path: info.outputPath(language + '-scrolled.png'),
        })
      }
      await expect(
        page.getByRole('button', { name: t['nr.dividendStart'] }),
      ).toBeVisible()
      await page.getByRole('button', { name: t['pf.next'] }).click()
      const rows = page.locator('.dividend-table').last().getByRole('row')
      await expect(rows).toHaveCount(5)
      await checkPeriodMenu(page, language, verify)
      await expect(page).toHaveURL(/\?from=2025-10-01&to=2025-12-31$/)
      await expect(
        page.getByRole('heading', { name: t['dv.inPeriod'].split('{{')[0]! }),
      ).toContainText('2025')
      // Another period starts on the first page of the same tab.
      await expect(rows).toHaveCount(21)
      await verify(language + '-quarter')

      data = { ...empty, periods: filled.periods }
      await button(
        t['rp.period'] +
          ' ' +
          t['pd.quarterOf']
            .replace('{{quarter}}', '4')
            .replace('{{year}}', '2025'),
      ).click()
      await button(t['pd.today']).click()
      await expect(page.getByText(t['dv.noneInPeriod'])).toBeVisible()
      await verify(language + '-nothing')
    },
  )
