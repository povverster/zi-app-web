import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'
import { calendarPeriods } from './period-menu'
import { expectAlternatingRows } from './rows'
import { expectSteady } from './steady'
import { invented } from './value-data'

const portfolio = {
  id: '00000000-0000-4000-8000-000000000012',
  name: 'Long term',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id
const periods = calendarPeriods([2025])
const filled = { ...invented(), periods }

async function open(page: Page, data: () => unknown) {
  await page.clock.setFixedTime(new Date('2025-12-31T12:00:00Z'))
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api' + base, (r) => r.fulfill({ json: portfolio }))
  await page.route('**/api' + base + '/balances**', (r) =>
    r.fulfill({
      json: {
        depositsKnownFrom: null,
        depositsKnownThrough: '2025-12-30',
        records: [
          {
            date: '2025-12-01',
            balanceUsd: '21000',
            indexLevel: '6800',
            depositsUsd: '0',
            indexBalanceUsd: '21000',
            differenceUsd: '0',
          },
        ],
        periods: [],
        summary: null,
      },
    }),
  )
  await page.route('**/api/portfolios/**/value**', (r) =>
    r.fulfill({ json: data() }),
  )
  await page.route('**/api/portfolios/value**', (r) =>
    r.fulfill({ json: data() }),
  )
}
async function check(page: Page) {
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
}

test('the chart and the shares fit every language and screen', async ({
  page,
}, info) => {
  test.slow()
  const mobile = info.project.name.includes('mobile')
  if (mobile) await page.setViewportSize({ width: 360, height: 800 })
  let data: unknown = filled
  await open(page, () => data)
  for (const lang of ['en', 'uk', 'ru'] as const) {
    const t = resources[lang].translation
    await page.goto(base)
    // Computers without Segoe UI, such as GitHub's, show the wider Arial.
    await page.addStyleTag({
      content: ':root { --font-sans: Arial, sans-serif }',
    })
    await page.locator('#language').selectOption(lang)
    await expect(page.getByText(t['vl.now'])).toBeVisible()
    await check(page)
    const shot = (name: string) =>
      page.screenshot({
        path: info.outputPath(name + '-' + lang + '.png'),
        fullPage: true,
      })
    await shot('value')
    await page.getByRole('tab', { name: t['pf.manage'] }).click()
    await expect(page.getByRole('heading', { name: t['bl.add'] })).toBeVisible()
    await check(page)
    await shot('manage')
    // The form for a new name does not change the open tab.
    await page.getByRole('button', { name: t['pf.rename'] }).click()
    await page.getByRole('button', { name: t['pf.cancel'] }).click()
    await expect(
      page.getByRole('tab', { name: t['pf.manage'] }),
    ).toHaveAttribute('aria-selected', 'true')
    await page.getByRole('tab', { name: t['vl.owned'] }).click()
    const rows = page.locator('.share-table tbody tr')
    await expect(rows).toHaveCount(6)
    await expectAlternatingRows(rows)
    // A long name does not make its row higher.
    const heights = await rows.evaluateAll((items) =>
      items.map((item) => Math.round(item.getBoundingClientRect().height)),
    )
    expect(new Set(heights).size).toBe(1)
    expect(
      await page
        .locator('.share-scroll')
        .evaluate((box) => box.scrollWidth <= box.clientWidth),
    ).toBe(true)
    await check(page)
    await shot('owned')
  }
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  await expect(page.locator('.chart')).toBeVisible()
  await check(page)
  await page.screenshot({
    path: info.outputPath('portfolio-dark.png'),
    fullPage: true,
  })
  data = {
    ...filled,
    withoutCash: ['Third'],
    now: {
      ...filled.now,
      portfolios: [
        { ...portfolio, valueUsd: '15000', sharePercent: '68.2' },
        {
          id: '00000000-0000-4000-8000-000000000013',
          name: 'For the children',
          valueUsd: '7000',
          sharePercent: '31.8',
        },
      ],
    },
  }
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await page.locator('#language').selectOption('en')
  await expect(page.getByText('All portfolios together')).toBeVisible()
  await check(page)
  await page.screenshot({
    path: info.outputPath('overview.png'),
    fullPage: true,
  })
  await page.getByRole('tab', { name: 'Portfolios' }).click()
  await check(page)
  await page
    .getByRole('table', { name: 'Portfolios' })
    .getByRole('link', { name: 'Long term' })
    .click()
  await expect(page).toHaveURL(new RegExp(base + '$'))
})

test('the chart shows the amounts of any day', async ({ page }) => {
  const points = filled.points.slice(-5).map((point, i) => ({
    ...point,
    valueUsd: i === 2 ? null : point.valueUsd,
  }))
  await open(page, () => ({ ...filled, points }))
  // The address of the former page with a chart.
  await page.goto(base + '/performance')
  await expect(page).toHaveURL(new RegExp(base + '$'))
  const amounts = page.locator('.chart figcaption')
  const usd = (value: string) =>
    Number(value).toLocaleString('en', { minimumFractionDigits: 2 })
  await expect(amounts).toContainText('Dec 30, 2025')
  await expect(amounts).toContainText(usd(points[4]!.valueUsd!))
  const plot = page.getByRole('slider', { name: 'Day in the chart' })
  await plot.focus()
  await plot.press('ArrowLeft')
  await expect(amounts).toContainText('Dec 29, 2025')
  await plot.press('ArrowLeft')
  await expect(plot).toHaveAttribute('aria-valuetext', /Your portfolio: —/)
  await expect(page.locator('.chart-dot')).toHaveCount(2)
  await plot.press('Home')
  await expect(amounts).toContainText(usd(points[0]!.contributedUsd))
  // The missing day is a gap: the line starts twice.
  await expect(page.locator('path.chart-0')).toHaveAttribute(
    'd',
    /^M[^M]+M[^M]+$/,
  )
  const box = (await plot.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.99, box.y + 20)
  await expect(amounts).toContainText('Dec 30, 2025')
})

test('the amounts above the chart keep their places', async ({
  page,
}, info) => {
  const desktop = info.project.name.includes('desktop')
  if (desktop) await page.setViewportSize({ width: 1280, height: 900 })
  // From a few dollars to six digits, and some days without a value.
  const points = filled.points.map((point, i) => ({
    ...point,
    valueUsd: i % 40 === 7 ? null : (i * i * 3.7).toFixed(2),
    indexUsd: (i * 910.7).toFixed(2),
    contributedUsd: (i * 808.8).toFixed(2),
  }))
  await open(page, () => ({ ...filled, points }))
  for (const lang of ['en', 'uk', 'ru'] as const) {
    for (const period of ['', '?from=2025-01-01&to=2025-12-31']) {
      await page.goto(base + period)
      await page.addStyleTag({
        content: ':root { --font-sans: Arial, sans-serif }',
      })
      await page.locator('#language').selectOption(lang)
      await expectSteady(page, page.getByRole('slider'))
      const texts = page.locator('.chart figcaption')
      // On a computer the day and the three amounts take one line.
      if (desktop)
        expect((await texts.boundingBox())!.height, lang + period).toBeLessThan(
          30,
        )
      await page.locator('.chart').screenshot({
        path: info.outputPath(lang + period.slice(1, 5) + '.png'),
      })
    }
  }
})

test('people see that prices are missing, old or wrong', async ({
  page,
}, info) => {
  const assets = filled.now.assets.map((item, i) =>
    i ? item : { ...item, valueUsd: null, gainUsd: null, gainPercent: null },
  )
  let updating = true
  await open(page, () => ({
    ...filled,
    updating,
    missingPrices: ['DEMO'],
    oldPrices: ['AB', 'TEST', 'ZZ'].map((symbol, i) => ({
      symbol,
      date: i ? '2025-12-02' : '2025-12-29',
    })),
    unusualPrices: ['SAMPLE'],
    summary: null,
    now: {
      ...filled.now,
      assets: assets.map((item) => ({ ...item, sharePercent: null })),
      totalUsd: null,
      cashPercent: null,
    },
  }))
  await page.goto(base)
  await expect(page.getByText('Prices are being loaded.')).toBeVisible()
  await expect(page.getByText('Prices could not be loaded for')).toHaveCount(0)
  // The page reads the prices again by itself.
  updating = false
  await page.clock.runFor(5000)
  await expect(
    page.getByText('Prices could not be loaded for DEMO.'),
  ).toBeVisible()
  await expect(
    page.getByText(
      'the values can be wrong. Last known prices: AB – Dec 29, 2025; TEST, ZZ – Dec 2, 2025.',
    ),
  ).toBeVisible()
  await expect(
    page.getByText('The prices of SAMPLE do not match your trades'),
  ).toBeVisible()
  await page.getByRole('tab', { name: 'What you own' }).click()
  // People see it next to the shares too.
  await expect(
    page.getByText('Prices could not be loaded for DEMO.'),
  ).toBeVisible()
  const row = page.getByRole('row', { name: /^DEMO/ })
  await expect(row.getByRole('cell').last()).toHaveText('—')
  await check(page)
  await page.screenshot({
    path: info.outputPath('notices.png'),
    fullPage: true,
  })
})

test('an administrator sees which prices could not be loaded', async ({
  page,
}, info) => {
  let problems: unknown[] = []
  await page.route('**/api/auth/me', (r) =>
    r.fulfill({ json: { ...testAccount, role: 'SuperAdmin' } }),
  )
  await page.route('**/api/market-prices/problems', (r) =>
    r.fulfill({ json: problems }),
  )
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('.price-problems')).toHaveCount(0)
  problems = [
    {
      symbol: 'SP500.IDX',
      reason: 'Unavailable',
      pricesThrough: '2025-12-29',
    },
    { symbol: 'DEMO.US', reason: 'Unavailable', pricesThrough: null },
    { symbol: 'TEST.US', reason: 'UnknownSymbol', pricesThrough: null },
  ]
  for (const lang of ['en', 'uk', 'ru'] as const) {
    await page.reload()
    await page.locator('#language').selectOption(lang)
    await expect(page.locator('.price-problems')).toContainText('S&P 500')
    await check(page)
    await page.screenshot({
      path: info.outputPath('admin-' + lang + '.png'),
      fullPage: true,
    })
  }
  await page.locator('#language').selectOption('en')
  await expect(page.locator('.price-problems .perf-warning')).toHaveText([
    'Freedom24 did not answer: S&P 500 (last price Dec 29, 2025), DEMO.',
    'Freedom24 does not know these symbols: TEST. Check them in the catalog.',
  ])
})
