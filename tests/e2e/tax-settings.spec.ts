import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { resources } from '../../src/i18n/resources'
import { testAccount } from '../../src/test/accounts'

const settings = {
  id: '00000000-0000-4000-8000-000000000005',
  taxYear: 2025,
  createdAtUtc: '2026-01-05T14:00:00Z',
  investmentIncomePercent: '18.125',
  militaryPercent: '5',
  dividendIncomePercent: '9',
}
test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/tax-report/years', (r) =>
    r.fulfill({ json: [2026, 2025, 2024] }),
  )
  await page.route('**/api/tax-settings/2025/history?*', (r) =>
    r.fulfill({
      json: { items: [settings], page: 1, pageSize: 20, totalCount: 1 },
    }),
  )
})
test('yearly tax settings are accessible in all three languages', async ({
  page,
}, info) => {
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  for (const lang of ['en', 'uk', 'ru'] as const) {
    const t = resources[lang].translation
    await page.goto('/tax-settings/2025')
    await page.locator('#language').selectOption(lang)
    await expect(page.getByLabel(t['tx.investmentIncomePercent'])).toHaveValue(
      lang === 'en' ? '18.125' : '18,125',
    )
    for (const view of ['settings', 'versions']) {
      if (view === 'versions') {
        const name = t['tx.revisions'].replace('{{total}}', '1')
        await page.getByRole('tab', { name }).click()
        await expect(
          page.getByRole('table', { name }).getByRole('cell'),
        ).toHaveText([lang === 'en' ? '18.125%' : '18,125%', '5%', '9%'])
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
      if (lang === 'uk')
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
