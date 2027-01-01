import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { resources } from '../../src/i18n/resources'
import { languages } from '../../src/i18n/languages'
import { testAccount } from '../../src/test/accounts'
import { base, draft, pid, portfolio, rid } from './report-fixture'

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
      t['home.title'],
    )
    for (const width of [761, 980, 320]) {
      await page.setViewportSize({ width, height: 640 })
      await checkLayout(page)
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
    await expect(nav.getByRole('link', { name: t['tx.annual'] })).toBeVisible()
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
      nav.getByRole('link', { name: t['nav.portfolios'] }),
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
  const usd = '-9007199254740993.000000000001'
  const uah = '-1234567890123456.000000000001'
  await page.route('**/api/portfolios/' + pid, (r) =>
    r.fulfill({ json: portfolio }),
  )
  await page.route('**/api' + base + '/' + rid, (r) =>
    r.fulfill({
      json: {
        ...draft,
        totals: { ...draft.totals, profitUsd: usd, profitUah: uah },
      },
    }),
  )
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto(base + '/' + rid)
  const name = 'Realized result for the report year'
  const region = page.getByRole('region', { name })
  await expect(region).toHaveAttribute('tabindex', '0')
  await expect(region).toHaveAccessibleDescription(
    resources.en.translation['common.scrollTable'],
  )
  const figures = region
    .getByRole('row', { name: /Net realized gain or loss/ })
    .getByRole('cell')
  await expect(figures).toHaveText([
    '-9,007,199,254,740,993.00',
    '-1,234,567,890,123,456.00',
  ])
  await page.getByLabel('Show exact amounts without rounding').check()
  await expect(figures).toHaveText([usd, uah])
  await expect(figures.first()).toHaveCSS('white-space', 'nowrap')
  await checkLayout(page)
  await region.focus()
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(() => region.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0)
  await page.keyboard.press('Tab')
  await expect(
    page.getByLabel('Show exact amounts without rounding'),
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Download CSV' })).toBeFocused()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByRole('table', { name })).toBeVisible()
  await expect(region).toHaveCount(0)
  await checkLayout(page)
})
