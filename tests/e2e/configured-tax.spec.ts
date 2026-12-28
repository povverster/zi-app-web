import AxeBuilder from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'
import { pid, rid, draft, portfolio } from './report-fixture'
const id = '00000000-0000-4000-8000-000000000004',
  sid = '00000000-0000-4000-8000-000000000005',
  base = '/portfolios/' + pid + '/configured-tax-reports'
const settings = {
  id: sid,
  taxYear: 2025,
  createdAtUtc: draft.createdAtUtc,
  investmentIncomePercent: '18.125',
  militaryPercent: '5',
  dividendIncomePercent: '9',
}
const configured = {
  ...draft,
  id,
  status: 'UserConfigured',
  schemaVersion: 'ziapp-configured-tax-report-v1',
  incomeScope: 'PortfolioStockEtfSalesOnly',
  dividendStatus: 'NotIncluded',
  sourceReport: draft,
  settings,
  sourceSnapshotSha256: 'A'.repeat(64),
  amounts: {
    netProfitUah: '0',
    lossUah: '0',
    taxBaseUah: '0',
    investmentTaxUah: '0.00',
    militaryTaxUah: '0.00',
    totalTaxUah: '0.00',
  },
}
test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/portfolios/' + pid, (r) =>
    r.fulfill({ json: portfolio }),
  )
  await page.route('**/api' + base + '/' + id, (r) =>
    r.fulfill({ json: configured }),
  )
  await page.route('**/api/portfolios/' + pid + '/tax-reports/' + rid, (r) =>
    r.fulfill({ json: draft }),
  )
  await page.route('**/api/tax-settings/2025/history?*', (r) =>
    r.fulfill({
      json: { items: [settings], page: 1, pageSize: 20, totalCount: 1 },
    }),
  )
})
test('yearly settings, draft selection and tax amounts are accessible in all three languages', async ({
  page,
}, info) => {
  test.slow()
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  for (const lang of ['en', 'uk', 'ru'] as const) {
    const t = resources[lang].translation
    await page.goto('/tax-settings/2025')
    await page.locator('#language').selectOption(lang)
    const rate = lang === 'en' ? '18.125' : '18,125'
    await expect(page.getByLabel(t['tx.investmentIncomePercent'])).toHaveValue(
      rate,
    )
    for (const view of ['settings', 'select', 'detail']) {
      if (view === 'select') {
        await page.goto('/portfolios/' + pid + '/tax-reports/' + rid)
        await page.getByRole('button', { name: t['tx.prepare'] }).click()
        await page
          .getByLabel(t['tx.choose'].replace('{{year}}', '2025'))
          .selectOption(sid)
        await expect(page.getByText(rate + '%', { exact: true })).toBeVisible()
      }
      if (view === 'detail') {
        await page.goto(base + '/' + id)
        await expect(
          page.getByRole('table', { name: t['tx.totals'] }),
        ).toBeVisible()
        await expect(
          page
            .getByRole('row', { name: new RegExp(t['tx.totalTaxUah']) })
            .getByRole('cell'),
        ).toHaveText(lang === 'en' ? '0.00' : '0,00')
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
      if (lang === 'uk' && view !== 'select')
        await page.screenshot({
          path: info.outputPath(view + '.png'),
          fullPage: true,
        })
    }
  }
})
test('year-specific rates accept localized decimals and reject invalid percentages before saving', async ({
  page,
}) => {
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'settings-csrf' } }),
  )
  const bodies: unknown[] = []
  await page.route('**/api/tax-settings/2025', async (r) => {
    const body = r.request().postDataJSON()
    bodies.push(body)
    expect(r.request().headers()['x-csrf-token']).toBe('settings-csrf')
    await r.fulfill({ status: 201, json: { ...settings, ...body } })
  })
  await page.goto('/tax-settings/2025')
  await page.locator('#language').selectOption('uk')
  const t = resources.uk.translation
  const rate = page.getByLabel(t['tx.investmentIncomePercent'])
  await rate.fill('100,0001')
  await page.getByRole('button', { name: t['tx.saveSettings'] }).click()
  await expect(page.getByRole('alert')).toHaveText(t['tx.invalidRates'])
  await expect(rate).toBeFocused()
  await expect(rate).toHaveAccessibleDescription(
    t['tx.invalidRates'] + ' ' + t['tx.rateHelp'],
  )
  expect(bodies).toHaveLength(0)
  await rate.fill('0,0001')
  await page.getByRole('button', { name: t['tx.saveSettings'] }).click()
  await expect(
    page.getByRole('status').filter({ hasText: '2025' }),
  ).toBeVisible()
  expect(bodies).toEqual([
    {
      investmentIncomePercent: '0.0001',
      militaryPercent: '5',
      dividendIncomePercent: '9',
    },
  ])
})
test('old settings revisions are selectable across pages without carrying over the previous selection', async ({
  page,
}) => {
  const old = '00000000-0000-4000-8000-000000000006'
  await page.route('**/api/tax-settings/2025/history?*', (r) => {
    const n = Number(new URL(r.request().url()).searchParams.get('page'))
    return r.fulfill({
      json: {
        items: [n === 1 ? settings : { ...settings, id: old }],
        page: n,
        pageSize: 20,
        totalCount: 21,
      },
    })
  })
  await page.goto('/portfolios/' + pid + '/tax-reports/' + rid)
  await page
    .getByRole('button', { name: 'Calculate tax from this draft' })
    .click()
  const pick = page.getByLabel('Rate revision for 2025')
  await pick.selectOption(sid)
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(pick.locator('option[value="' + old + '"]')).toHaveCount(1)
  await expect(
    page.getByRole('button', { name: 'Save tax report' }),
  ).toBeDisabled()
  await pick.selectOption(old)
  await expect(
    page.getByRole('button', { name: 'Save tax report' }),
  ).toBeEnabled()
})
