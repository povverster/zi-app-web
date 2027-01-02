import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'
import { calendarPeriods, checkPeriodMenu } from './period-menu'

const portfolio = {
  id: '00000000-0000-4000-8000-000000000011',
  name: 'Invented portfolio with a rather long name',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id
// 24 invented months, so the list has two pages.
const records = Array.from({ length: 24 }, (_, i) => ({
  date: `${2023 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}-01`,
  balanceUsd: String(123456.78 + i * 1000),
  indexLevel: String(5000.25 + i * 50),
  depositsUsd: i ? '950' : '0',
  indexBalanceUsd: String(123456.78 + i * 1100),
  differenceUsd: String(-i * 100),
}))
const filled = {
  depositsKnownFrom: '2023-02-01',
  depositsKnownThrough: '2024-11-20',
  records,
  periods: calendarPeriods([2024, 2023]),
  summary: {
    from: '2023-01-01',
    to: '2024-12-01',
    startUsd: '123456.78',
    depositsUsd: '21850',
    contributedUsd: '145306.78',
    balanceUsd: '146456.78',
    gainUsd: '1150',
    gainPercent: '0.79',
    indexBalanceUsd: '148756.78',
    indexGainUsd: '3450',
    indexGainPercent: '2.37',
    differenceUsd: '-2300',
    indexChangePercent: '23',
  },
}
const empty = {
  depositsKnownFrom: null,
  depositsKnownThrough: null,
  records: [],
  periods: [],
  summary: null,
}
test('the comparison fits every language and screen and stays accessible', async ({
  page,
}, info) => {
  test.slow()
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  let data: unknown = empty
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'test-csrf' } }),
  )
  await page.route('**/api' + base, (r) => r.fulfill({ json: portfolio }))
  await page.route('**/api' + base + '/balances{,?*}', (r) => {
    if (r.request().method() === 'POST') data = filled
    return r.fulfill({ json: data })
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
    data = empty
    await page.goto(base)
    await page.locator('#language').selectOption(language)
    await expect(page.getByRole('heading', { name: t['bl.add'] })).toBeVisible()
    await expect(
      page.getByRole('heading', { name: t['bl.yourResult'] }),
    ).toHaveCount(0)
    await verify(language + '-empty')

    await page.getByLabel(t['bl.date'], { exact: true }).fill('2024-12-01')
    await page.getByLabel(t['bl.balanceUsd']).fill('146456')
    await page.getByLabel(t['bl.level']).fill('6150')
    await page.getByRole('button', { name: t['bl.save'] }).click()
    await expect(page.getByText(t['bl.saved'])).toBeVisible()
    await expect(
      page.getByRole('heading', { name: t['bl.yourResult'] }),
    ).toBeVisible()
    await page.getByLabel(t['bl.level']).fill('615')
    await verify(language + '-portfolio')
    await checkPeriodMenu(page, language, verify)

    await page.getByRole('link', { name: t['bl.all'] }).click()
    await expect(page).toHaveURL(/\/balances\?from=2024-10-01&to=2024-12-31$/)
    await expect(
      page.getByRole('heading', { name: t['bl.title'], exact: true }),
    ).toBeVisible()
    await expect(page).toHaveTitle(t['bl.title'] + ' · ZiApp')
    await expect(page.getByText(t['bl.details'])).toBeVisible()
    await verify(language + '-details')

    await page
      .getByRole('tab', { name: t['bl.records'].replace(/\{\{.*/, '') })
      .click()
    await verify(language + '-records')
    const list = page.locator('.perf-scroll')
    // The records are from the same quarter as the result.
    await expect(list.getByRole('button')).toHaveCount(3)
    await page
      .getByRole('button', { name: new RegExp('^' + t['rp.period'] + ' ') })
      .click()
    await page.getByRole('button', { name: t['pd.all'], exact: true }).click()
    await expect(list.getByRole('button')).toHaveCount(20)
    await page.getByRole('button', { name: t['pf.next'] }).click()
    await expect(list.getByRole('button')).toHaveCount(4)
    await list.getByRole('button').last().click()
    await expect(page.getByLabel(t['bl.balanceUsd'])).toBeFocused()
    await page.getByRole('button', { name: t['bl.delete'] }).click()
    await verify(language + '-edit')
  }
})
