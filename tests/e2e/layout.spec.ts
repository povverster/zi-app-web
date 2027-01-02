import { expect, test } from '@playwright/test'
import { resources } from '../../src/i18n/resources'
import { testAccount } from '../../src/test/accounts'

const pages = {
  User: [
    '/',
    '/portfolios',
    '/portfolios/new',
    '/instruments',
    '/tax-report',
    '/tax-settings',
    '/account',
    '/nowhere',
  ],
  SuperAdmin: [
    '/',
    '/instruments',
    '/instruments/import',
    '/account',
    '/connection',
    '/admin/accounts',
    '/admin/accounts/new',
    '/admin/prices',
  ],
}

// The user wants all pages to look alike. Blocks and forms fill the same width on each of them.
test('every page has the same width, edges and title size', async ({
  page,
}) => {
  const layouts: Record<string, string[]> = {}
  for (const [role, paths] of Object.entries(pages)) {
    await page.route('**/api/auth/me', (r) =>
      r.fulfill({ json: { ...testAccount, role } }),
    )
    for (const path of paths) {
      await page.goto(path)
      // The check of the session is a page too, for a moment.
      await expect(
        page
          .getByRole('heading', { level: 1 })
          .filter({ hasNotText: resources.en.translation['auth.loading'] }),
      ).toBeVisible()
      const layout = await page.locator('.page:visible').evaluate((content) => {
        const { left, width } = content.getBoundingClientRect()
        const { paddingLeft, paddingRight } = getComputedStyle(content)
        const { fontSize } = getComputedStyle(content.querySelector('h1')!)
        return [left, width, paddingLeft, paddingRight, fontSize].join(' ')
      })
      ;(layouts[layout] ??= []).push(role + ' ' + path)
    }
  }
  // Pages with another layout have their own line here.
  expect(Object.values(layouts)).toHaveLength(1)
})
