import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { languages } from '../../src/i18n/languages'
import { resources } from '../../src/i18n/resources'
import { checkPeriodMenu } from './period-menu'
import { expectAlternatingRows } from './rows'

// Invented assets and answers.
const symbols = ['SP500.IDX', 'DEMO.US', 'TEST.US', 'GONE.US', 'LONGNAME.US']
const state = {
  checkedAtUtc: '2025-12-30T22:15:00Z',
  requests: 48,
  failed: 3,
  assets: symbols.map((symbol, i) => ({
    symbol,
    pricesThrough: i === 3 ? null : i === 2 ? '2025-12-22' : '2025-12-30',
    isOld: i === 2 || i === 3,
    error: i === 3 ? 'UnknownSymbol' : null,
    askedAtUtc: i === 4 ? null : '2025-12-30T22:15:00Z',
  })),
}
const answers = Array.from({ length: 20 }, (_, i) => ({
  id: '019a0000-0000-7000-8000-' + String(i).padStart(12, '0'),
  symbol: symbols[i % 5],
  askedAtUtc: `2025-12-${30 - i}T22:15:04Z`,
  fromDay: '2025-12-16',
  milliseconds: 120 + i * 437,
  httpStatus: i === 1 ? 403 : i === 2 ? null : 200,
  error: [null, 'Unavailable', 'Unavailable', 'UnknownSymbol'][i] ?? null,
  days: [9, 0, 0, 0][i] ?? 1234,
}))

async function start(page: Page) {
  const queries: string[] = []
  await page.route('**/api/auth/me', (r) =>
    r.fulfill({ json: { ...testAccount, role: 'SuperAdmin' } }),
  )
  await page.route('**/api/market-prices/state', (r) =>
    r.fulfill({ json: state }),
  )
  await page.route('**/api/market-prices/answers?**', (r) => {
    queries.push(new URL(r.request().url()).search)
    return r.fulfill({
      json: {
        items: answers,
        page: 1,
        pageSize: 20,
        totalCount: 48,
        symbols,
        since: '2025-10-15T09:00:00Z',
      },
    })
  })
  await page.goto('/admin/prices')
  // Computers without Segoe UI, such as GitHub's, show the wider Arial.
  await page.addStyleTag({
    content: ':root { --font-sans: Arial, sans-serif }',
  })
  return queries
}

test('administrators read how the source of the prices answered', async ({
  page,
}, info) => {
  const queries = await start(page)
  for (const { code: lang } of languages) {
    const t = resources[lang].translation
    await page.locator('#language').selectOption(lang)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t['pa.title'],
    )
    for (const tab of ['assets', 'requests'] as const) {
      const name = t[`pa.${tab}`].replace('{{total}}', '5')
      await page.getByRole('tab', { name }).click()
      const rows = page.locator('.price-answers tbody tr')
      await expect(rows).toHaveCount(tab === 'assets' ? 5 : 20)
      await expectAlternatingRows(rows)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      await page.screenshot({
        path: info.outputPath(`${tab}-${lang}.png`),
        fullPage: true,
      })
      const scan = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      expect(scan.violations).toEqual([])
    }
  }
  await page.locator('#language').selectOption('en')
  await checkPeriodMenu(page, 'en', async (name) => {
    await page.screenshot({ path: info.outputPath(name + '.png') })
  })

  // An asset opens its own requests, and a filter starts at the first page again.
  await page.getByRole('tab', { name: 'Assets: 5' }).click()
  await page.getByRole('button', { name: 'Show the requests for DEMO' }).click()
  await expect(page.getByLabel('Asset')).toHaveValue('DEMO.US')
  await page.getByRole('button', { name: 'Next page' }).click()
  await page.getByLabel('Result').selectOption('No answer or refused')
  await expect
    .poll(() => queries.at(-1))
    .toBe('?page=1&pageSize=20&symbol=DEMO.US&outcome=Unavailable')
})
