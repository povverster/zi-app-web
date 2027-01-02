// Temporary, see src/pages/balance-import.tsx.
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { testAccount } from '../../src/test/accounts'
import { resources } from '../../src/i18n/resources'
import { workbook } from '../real-api/broker-workbook'

const portfolio = {
  id: '00000000-0000-4000-8000-000000000011',
  name: 'Invented portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id
const existing = {
  date: '2025-01-01',
  balanceUsd: '1000',
  indexLevel: '5000',
  depositsUsd: '0',
  indexBalanceUsd: '1000',
  differenceUsd: '0',
}

test('the Excel import fits every language and screen and stays accessible', async ({
  page,
}, info) => {
  if (info.project.name.includes('mobile'))
    await page.setViewportSize({ width: 320, height: 800 })
  await page.route('**/api/auth/me', (r) => r.fulfill({ json: testAccount }))
  await page.route('**/api/auth/csrf', (r) =>
    r.fulfill({ json: { token: 'test-csrf' } }),
  )
  await page.route('**/api' + base, (r) => r.fulfill({ json: portfolio }))
  await page.route('**/api' + base + '/balances', (r) =>
    r.fulfill({
      json: {
        depositsKnownFrom: null,
        depositsKnownThrough: null,
        records: [existing],
        periods: [],
        summary: null,
      },
    }),
  )
  for (const language of ['en', 'uk', 'ru'] as const) {
    const t = resources[language].translation
    await page.goto(base)
    await page.locator('#language').selectOption(language)
    await page.getByRole('link', { name: t['bi.title'] }).click()
    await page.getByLabel(t['bi.file']).setInputFiles({
      name: 'balances.xlsx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: workbook([
        ['Date', 'Balance', 'S&P500'],
        ['2025-01-01', '1000', '5000'],
        ['2025-02-01', '123456.78', '5500.25'],
      ]),
    })
    const add = page.getByRole('button', {
      name: t['bi.add'].replace('{{total}}', '1'),
    })
    await expect(add).toBeVisible()
    await expect(page.getByText(t['bi.known'])).toBeVisible()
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
      path: info.outputPath(language + '.png'),
      fullPage: true,
    })
    await add.click()
    await expect(
      page.getByText(t['bi.done'].replace('{{total}}', '1')),
    ).toBeVisible()
  }
})
