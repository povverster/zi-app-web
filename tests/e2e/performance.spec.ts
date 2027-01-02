import AxeBuilder from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'
import { expectAlternatingRows } from './rows'

const pid = '01900000-0000-7000-8000-000000000002'
const base = '/portfolios/' + pid
const path = base + '/performance'
const from = '2025-02-03',
  to = '2025-02-06'
const url = path + '?from=' + from + '&to=' + to
const sessions = ['0', '10', '10', '11.1'].map((v, i) => ({
  date: '2025-02-0' + (i + 3),
  cashUsd: '123.1',
  valueUsd: '1122.1',
  securitiesUsd: '999',
  depositsUsd: null,
  withdrawalsUsd: null,
  netDividendsUsd: null,
  dailyPercent: i ? '1' : null,
  portfolioSince: from,
  portfolioPercent: v,
  comparison: {
    since: from,
    portfolioPercent: v,
    benchmarkPercent: ['0', '5', '5', '7.1'][i],
    spreadPercentagePoints: ['0', '5', '5', '4'][i],
  },
  gaps: [],
}))
const data = {
  from,
  to,
  portfolioId: pid,
  source: 'fixture',
  method: 'daily-usd-twr-v1',
  benchmark: 'Sp500GrossTotalReturn',
  cashRevision: 1,
  sessions,
}
const cash = {
  revision: 1,
  openingAtUtc: '2025-02-03T21:00:00+00:00',
  openingUsd: '0',
  flowsConfirmedThroughUtc: null,
  dividendsConfirmedThroughUtc: null,
  movements: [],
}
test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'test-csrf' } }),
  )
  await page.route('**/api' + base, (r) =>
    r.fulfill({
      json: {
        id: pid,
        name: 'Long term',
        baseCurrencyCode: 'USD',
        isArchived: false,
        createdAtUtc: '2025-01-01T00:00:00Z',
      },
    }),
  )
  await page.route('**/api' + path + '?from=*', (r) =>
    r.fulfill({ json: data }),
  )
  await page.route('**/api' + path + '/cash', (r) => r.fulfill({ json: cash }))
})
test('localized charts, keyboard selection, tables and cash form', async ({
  page,
}, info) => {
  test.slow()
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  for (const lang of ['en', 'uk', 'ru'] as const) {
    const t = resources[lang].translation
    await page.goto(url)
    await page.locator('#language').selectOption(lang)
    const slider = page.getByRole('slider')
    await expect(slider).toHaveValue('3')
    await expect(page.locator('.perf-metrics dd').first()).toHaveText(
      lang === 'en' ? '11.10%' : '11,10%',
    )
    await slider.press('ArrowLeft')
    await expect(page.locator('.perf-metrics dd').first()).toHaveText(
      lang === 'en' ? '10.00%' : '10,00%',
    )
    await slider.press('End')
    await expectAlternatingRows(
      page.locator('.perf-scroll tbody tr:not([aria-current])'),
    )
    for (const screen of ['chart', 'editor']) {
      if (screen === 'editor') {
        await page
          .getByRole('button', { name: t['perf.statement'], exact: true })
          .click()
        await page.getByRole('button', { name: t['perf.add'] }).click()
        await page
          .locator('.perf-row select')
          .first()
          .selectOption('NetDividend')
      }
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: t[screen === 'chart' ? 'perf.title' : 'perf.statement'],
        }),
      ).toBeVisible()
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
      if (lang === 'en')
        await page.screenshot({
          path: info.outputPath(screen + '.png'),
          fullPage: true,
        })
    }
  }
})
test('dates, times and zones of the cash statement are sent with the right offset', async ({
  page,
}, info) => {
  let sent: unknown
  await page.route('**/api' + path + '/cash', (r) => {
    if (r.request().method() !== 'PUT')
      return r.fulfill({
        json: { ...cash, openingAtUtc: '2025-02-03T21:00:09.123456+00:00' },
      })
    sent = r.request().postDataJSON()
    return r.fulfill({ status: 409 })
  })
  await page.goto(url)
  await page.getByRole('button', { name: 'Cash statement' }).click()
  const time = (name: string) => {
    const field = page.getByRole('group', { name, exact: true })
    return {
      day: field.getByLabel('Date', { exact: true }),
      time: field.getByLabel('Time', { exact: true }),
      zone: field.getByLabel('Time zone'),
    }
  }
  const opening = time('Opening balance as of')
  await expect(opening.time).toHaveValue('23:00:09')
  const add = page.getByRole('button', { name: 'Add movement' })
  for (const day of ['04', '05', '06']) {
    await add.click()
    const row = page.locator('.perf-row').last()
    await row.getByLabel('Amount (USD)').fill(day)
    await row.getByLabel('Date', { exact: true }).fill('2025-02-' + day)
    await row.getByLabel('Time', { exact: true }).fill('10:' + day)
  }
  // The rows after a removed one keep their own times.
  const rows = page.locator('.perf-row')
  await rows.nth(1).getByRole('button', { name: 'Remove' }).click()
  await rows.nth(1).getByLabel('Time zone').selectOption('New York')
  await time('Deposits and withdrawals through').day.fill('2025-02-06')
  await time('Deposits and withdrawals through').time.fill('22:30')
  // A zone alone does not confirm anything.
  await time('Dividends through').zone.selectOption('UTC')
  // On a computer a movement is one row.
  if (info.project.name.startsWith('desktop')) {
    const fields = await rows.nth(0).locator('.field').all()
    expect(fields).toHaveLength(5)
    const tops = await Promise.all(
      fields.map(async (field) => Math.round((await field.boundingBox())!.y)),
    )
    expect(new Set(tops).size).toBe(1)
  }
  const save = page.getByRole('button', { name: 'Save statement' })
  await save.click()
  await expect(page.getByRole('alert')).toContainText('The statement changed')
  expect(sent).toMatchObject({
    openingAt: '2025-02-03T23:00:09.123456+02:00',
    movements: [
      { amountUsd: '04', effectiveAt: '2025-02-04T10:04:00+02:00' },
      { amountUsd: '06', effectiveAt: '2025-02-06T10:06:00-05:00' },
    ],
    flowsConfirmedThrough: '2025-02-06T22:30:00+02:00',
    dividendsConfirmedThrough: null,
  })
  // Typing seconds keeps the field complete.
  await page.getByRole('button', { name: 'Discard edits and reload' }).click()
  await expect(opening.time).toHaveValue('23:00:09')
  await opening.time.focus()
  await page.keyboard.type('110507')
  await expect(opening.time).toHaveValue(/^(11|23):05:07$/)
})
test('a conflicting revision retains exact edits for review and explicitly reloads', async ({
  page,
}) => {
  let changed = false
  await page.route('**/api' + path + '/cash', async (r) => {
    if (r.request().method() === 'PUT') {
      expect(r.request().headers()['x-csrf-token']).toBe('test-csrf')
      expect(r.request().postDataJSON()).toMatchObject({
        expectedRevision: 1,
        openingUsd: '9007199254740993.000000000001',
        movements: [],
        flowsConfirmedThrough: null,
      })
      changed = true
      return r.fulfill({ status: 409 })
    }
    return r.fulfill({
      json: changed ? { ...cash, revision: 2, openingUsd: '99' } : cash,
    })
  })
  await page.goto(url)
  await page.getByRole('button', { name: 'Cash statement' }).click()
  const input = page.getByLabel('Opening cash (USD)').first()
  await input.fill('9007199254740993.000000000001')
  await page.getByRole('button', { name: 'Save statement' }).click()
  await expect(page.getByRole('alert')).toContainText('The statement changed')
  await page.getByText('Review saved version').click()
  await expect(page.getByLabel('Opening cash (USD)').last()).toHaveValue('99')
  await expect(input).toHaveValue('9007199254740993.000000000001')
  await page.getByRole('button', { name: 'Discard edits and reload' }).click()
  await expect(input).toHaveValue('99')
})
test('error retry, missing benchmark, independent portfolio and empty sessions', async ({
  page,
}) => {
  let stage = 'error'
  await page.route('**/api' + path + '?from=*', (r) => {
    if (stage === 'error') return r.fulfill({ status: 500 })
    const missing = {
      ...sessions[1],
      comparison: null,
      gaps: ['MissingBenchmarkClose'],
    }
    const restarted = {
      ...sessions[2],
      comparison: {
        ...sessions[2]!.comparison,
        since: '2025-02-05',
        portfolioPercent: '0',
        benchmarkPercent: '0',
        spreadPercentagePoints: '0',
      },
    }
    return r.fulfill({
      json: {
        ...data,
        sessions: stage === 'ready' ? [sessions[0], missing, restarted] : [],
      },
    })
  })
  await page.goto(url)
  await expect(page.getByRole('alert')).toBeVisible()
  stage = 'ready'
  await page.locator('.performance button').last().click()
  await expect(page.locator('.perf-plot path').first()).toHaveAttribute(
    'd',
    /^M[^L]+M[^L]+$/,
  )
  await page.getByRole('slider').press('ArrowLeft')
  await expect(page.locator('.portfolio-panel .perf-warning')).toHaveText(
    'Missing index close',
  )
  await page.getByRole('button', { name: 'Portfolio return' }).click()
  await expect(page.locator('.perf-metrics dd').first()).toHaveText('10.00%')
  await page
    .getByRole('button', { name: 'Daily balances and flows (USD)' })
    .click()
  await expect(page.getByRole('table')).toContainText('1,122.10')
  stage = 'empty'
  await page.reload()
  await expect(
    page.getByText('No completed trading sessions in this period.'),
  ).toBeVisible()
})
