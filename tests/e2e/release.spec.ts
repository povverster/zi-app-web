import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { resources } from '../../src/i18n/resources'
import { languages } from '../../src/i18n/languages'
import { testAccount } from '../../src/test/accounts'
import { complete, report } from '../../src/test/tax-report'

const portfolio = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Saved portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T14:00:00Z',
}

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({
      json: { ...testAccount, displayName: 'Investor'.repeat(12) },
    }),
  )
})

async function checkLayout(page: Page) {
  const problems = await page.evaluate(() => {
    const clipped = Array.from(
      document.querySelectorAll<HTMLElement>(
        'button, a, summary, h1, nav, .session-strip',
      ),
    )
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.textContent)
    return {
      horizontal: document.documentElement.scrollWidth > window.innerWidth,
      clipped,
    }
  })
  expect(problems).toEqual({ horizontal: false, clipped: [] })
}

test('navigation reflows at the tablet breakpoint and is operable by keyboard in each locale', async ({
  page,
}, info) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/portfolios?*', (r) =>
    r.fulfill({
      json: { items: [portfolio], page: 1, pageSize: 20, totalCount: 1 },
    }),
  )
  for (const { code } of languages) {
    const t = resources[code].translation
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/')
    await page.locator('#language').selectOption(code)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t['nav.overview'],
    )
    for (const width of [761, 980, 320]) {
      await page.setViewportSize({ width, height: 640 })
      await checkLayout(page)
      if (width > 760) {
        // Every menu item takes one line, also in the wider Arial of other computers.
        const style = await page.addStyleTag({
          content: ':root { --font-sans: Arial, sans-serif }',
        })
        const heights = await page
          .locator('.nav-item')
          .evaluateAll((items) =>
            items.map((item) => item.getBoundingClientRect().height),
          )
        expect(Math.max(...heights)).toBeLessThan(50)
        await style.evaluate((item) => (item as HTMLElement).remove())
      }
      if (code === 'uk' && width === 761)
        await page.screenshot({ path: info.outputPath('tablet.png') })
    }
    const menu = page.getByRole('button', { name: t['nav.menu'], exact: true })
    const nav = page.getByRole('navigation', { name: t['nav.label'] })
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await expect(nav).toBeHidden()
    await menu.focus()
    await page.keyboard.press('Space')
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    await expect(nav.getByRole('link', { name: t['rp.all'] })).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(
      nav.getByRole('link', { name: t['nav.overview'] }),
    ).toBeFocused()
    await checkLayout(page)
    if (code === 'uk')
      await page.screenshot({ path: info.outputPath('menu.png') })
    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(scan.violations).toEqual([])
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
    await expect(nav).toBeHidden()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(
      nav.getByRole('link', { name: t['nav.portfolios'], exact: true }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
    await expect(nav).toBeHidden()
    await expect(
      page.getByRole('link', { name: /Saved portfolio/ }),
    ).toBeVisible()
    for (const width of [320, 760, 761, 1024]) {
      await page.setViewportSize({ width, height: 640 })
      await expect(nav).toBeVisible({ visible: width > 760 })
      await expect(menu).toBeVisible({ visible: width <= 760 })
      await checkLayout(page)
    }
  }
})

test('long decimal results scroll within the named table region and keep keyboard focus on the page', async ({
  page,
}) => {
  const loss = '-9007199254740993.000000000001'
  const uah = '-1234567890123456.000000000001'
  const year = report.years[0]!
  await page.route('**/api/tax-report/years', (r) =>
    r.fulfill({ json: [2026, 2025] }),
  )
  await page.route('**/api/tax-report?*', (r) =>
    r.fulfill({
      json: complete({
        ...report,
        years: [
          {
            ...year,
            sales: { ...year.sales, incomeUah: uah },
            earlierLossUah: loss,
          },
        ],
      }),
    }),
  )
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/tax-report')
  await page.getByRole('button', { name: 'Generate tax report' }).click()
  const name = 'Tax for 2025'
  const region = page.getByRole('region', { name })
  await expect(region).toHaveAttribute('tabindex', '0')
  await expect(region).toHaveAccessibleDescription(
    resources.en.translation['common.scrollTable'],
  )
  const figures = region.getByRole('row', { name: /Sales/ }).getByRole('cell')
  const shown = () =>
    figures.evaluateAll((cells) => cells.slice(0, 2).map((c) => c.textContent))
  expect(await shown()).toEqual([
    '-1,234,567,890,123,456.00',
    '-9,007,199,254,740,993.00',
  ])
  await page.getByLabel('Show exact amounts without rounding').check()
  expect(await shown()).toEqual([uah, loss])
  await expect(figures.first()).toHaveCSS('white-space', 'nowrap')
  await checkLayout(page)
  await region.focus()
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(() => region.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0)
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('link', { name: 'National Bank of Ukraine open data' }),
  ).toBeFocused()
  await page.getByRole('tab', { name: 'Summary' }).focus()
  await page.keyboard.press('Tab')
  const exact = page.getByLabel('Show exact amounts without rounding')
  await expect(exact).toBeFocused()
  await page.keyboard.press('Space')
  await expect(exact).not.toBeChecked()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByRole('table', { name })).toBeVisible()
  await expect(region).toHaveCount(0)
  await checkLayout(page)
})
