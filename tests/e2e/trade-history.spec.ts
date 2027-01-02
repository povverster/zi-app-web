import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { languages } from '../../src/i18n/languages'
import { resources } from '../../src/i18n/resources'
import { calendarPeriods, checkPeriodMenu } from './period-menu'
import { expectAlternatingRows } from './rows'

// Invented trades with values that are longer than usual.
const id = (n: number) =>
  '019a0000-0000-7000-8000-' + String(n).padStart(12, '0')
const base = '/portfolios/' + id(11) + '/trades'
const trades = Array.from({ length: 20 }, (_, i) => ({
  id: id(100 + i),
  portfolioId: id(11),
  fifoOrderId: id(100 + i),
  instrumentId: id(31),
  side: i % 3 ? 'Buy' : 'Sell',
  executedAtOriginal: null,
  executedAtUtc: `2025-12-${30 - i}T14:30:00Z`,
  quantity: ['7', '0.12345678', '12345'][i % 3]!,
  unitPriceUsd: ['469.198', '1234.5678', '20'][i % 3]!,
  feeUsd: '2.14',
  brokerTransactionId: null,
  isSuperseded: i === 2,
  rateStatus: ['Resolved', 'Pending', 'LinkedUnverified'][i % 3]!,
  symbol: i % 2 ? 'AB' : 'LONGNAME',
  amountUsd: ['3284.39', '152.42', '246900'][i % 3]!,
  rateToUah: i % 3 === 1 ? null : '41.5001',
}))

test('the trade history fits every language and screen and stays accessible', async ({
  page,
}, info) => {
  test.slow()
  const phone = info.project.name.includes('mobile')
  const queries: URLSearchParams[] = []
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/portfolios/' + id(11), (r) =>
    r.fulfill({
      json: {
        id: id(11),
        name: 'Invented portfolio',
        baseCurrencyCode: 'USD',
        isArchived: false,
        createdAtUtc: '2025-01-01T00:00:00Z',
      },
    }),
  )
  await page.route('**/api' + base + '/exchange-rates/pending', (r) =>
    r.fulfill({ json: { pending: 0 } }),
  )
  await page.route('**/api' + base + '?**', (r) => {
    queries.push(new URL(r.request().url()).searchParams)
    return r.fulfill({
      json: {
        items: trades,
        page: 1,
        pageSize: 20,
        totalCount: 45,
        periods: calendarPeriods([2025, 2024]),
        assets: [{ id: id(31), symbol: 'LONGNAME' }],
      },
    })
  })
  await page.goto(base)
  // Computers without Segoe UI, such as GitHub's, show the wider Arial.
  await page.addStyleTag({
    content: ':root { --font-sans: Arial, sans-serif }',
  })
  for (const { code } of languages) {
    const t = resources[code].translation
    await page.locator('#language').selectOption(code)
    const table = page.getByRole('table')
    await expect(table).toContainText(t['th.total'].replace('{{total}}', '45'))
    for (const width of phone ? [320, 412] : [1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
    }
    await page.screenshot({
      path: info.outputPath(code + '.png'),
      fullPage: true,
    })
    await expectAlternatingRows(table.locator('tbody tr'))
    const date = table.getByRole('rowheader').nth(4)
    const box = (await date.boundingBox())!
    if (phone) {
      // The amounts move sideways under the date, which stays in view.
      const area = page.locator('.ledger-scroll')
      await area.evaluate((item) => item.scrollTo({ left: 1000 }))
      await table.getByRole('row').nth(5).scrollIntoViewIfNeeded()
      await expect(
        table.getByRole('row').nth(5).getByRole('cell').last(),
      ).toBeInViewport()
      expect((await date.boundingBox())!.x).toBeCloseTo(box.x, 0)
    } else {
      // One line per trade, with all columns on the screen. The third trade
      // is replaced, which takes a second line.
      const heights = await table
        .getByRole('rowheader')
        .evaluateAll((cells) =>
          cells.map((cell) => cell.getBoundingClientRect().height),
        )
      expect(heights.filter((height) => height > 50)).toHaveLength(1)
      await expect(page.getByText(t['common.scrollTable'])).toHaveCount(0)
    }
    const scan = async (area = 'body') =>
      expect(
        (
          await new AxeBuilder({ page })
            .include(area)
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze()
        ).violations,
      ).toEqual([])
    await scan()
    await page.evaluate(() => scrollTo(0, 0))
    for (const width of phone ? [320] : [1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await checkPeriodMenu(page, code, async (name) => {
        // The open list covers a part of the table.
        await scan('.period-menu')
        await page.screenshot({
          path: info.outputPath(name + '-' + width + '.png'),
        })
      })
      await page.getByRole('button', { name: t['th.clear'] }).click()
    }
  }
  await page.locator('#language').selectOption('en')
  const period = (name: string) =>
    page.getByRole('button', { name: 'Period ' + name })
  await period('All time').click()
  await page.getByRole('button', { name: 'Year', exact: true }).click()
  await page.getByRole('button', { name: '2024', exact: true }).click()
  await page.getByRole('button', { name: 'Amount, USD' }).click()
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect
    .poll(() => Object.fromEntries(queries.at(-1)!))
    .toEqual({
      page: '2',
      pageSize: '20',
      sort: 'Amount',
      descending: 'true',
      from: '2024-01-01',
      to: '2024-12-31',
      includeSuperseded: 'false',
    })
  await expect(period('2024')).toBeInViewport()
})
