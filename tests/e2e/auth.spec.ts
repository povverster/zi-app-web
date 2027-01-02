import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { resources } from '../../src/i18n/resources'
import { languages } from '../../src/i18n/languages'
import { testAdmin, testAccount } from '../../src/test/accounts'

test('login has all languages, accessible states and no 320px overflow', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (route) => route.fulfill({ status: 401 }))
  await page.goto('/')
  await expect(page).toHaveURL('/login')
  for (const language of languages) {
    await page.getByRole('combobox').selectOption(language.code)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      resources[language.code].translation['auth.title'],
    )
    // Nothing to open before sign-in, so the page has no menu.
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.locator('.topbar .brand')).toBeVisible()
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
      ).violations,
    ).toEqual([])
    await page.screenshot({
      path: info.outputPath('login-' + language.code + '.png'),
      fullPage: true,
    })
  }
  await page.setViewportSize({ width: 320, height: 850 })
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  await page.screenshot({ path: info.outputPath('login-320.png') })
})

test('account creation screens are translated, accessible and preserve admin privilege choice', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAdmin }),
  )
  await page.goto('/admin/accounts/new')
  for (const language of languages) {
    await page.locator('#language').selectOption(language.code)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      resources[language.code].translation['accounts.title'],
    )
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
      ).violations,
    ).toEqual([])
    await page.screenshot({
      path: info.outputPath('accounts-' + language.code + '.png'),
      fullPage: true,
    })
  }
  await page.locator('#account-role').selectOption('SuperAdmin')
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await page.setViewportSize({ width: 320, height: 850 })
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
})

test('admin start page is translated, accessible and offers only administration', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAdmin }),
  )
  await page.setViewportSize({ width: 320, height: 850 })
  await page.goto('/')
  for (const language of languages) {
    const t = resources[language.code].translation
    await page.locator('#language').selectOption(language.code)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t['admin.title'],
    )
    await expect(page.getByRole('main').getByRole('link')).toHaveText([
      t['acct.openAll'],
      t['hs.splits'],
    ])
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
      ).violations,
    ).toEqual([])
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.screenshot({
    path: info.outputPath('admin-home.png'),
    fullPage: true,
  })
})

test('non-admin cannot reach the create-account form', async ({ page }) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAccount }),
  )
  await page.goto('/admin/accounts/new')
  await expect(
    page.getByRole('heading', { name: 'Access restricted' }),
  ).toBeVisible()
  await expect(page.getByRole('form')).toHaveCount(0)
  const menu = page.getByRole('button', { name: 'Menu', exact: true })
  if (await menu.isVisible()) await menu.click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Accounts' })).toHaveCount(0)
})

test('expired write clears the protected form and rejected logout does not pretend success', async ({
  page,
}) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAdmin }),
  )
  await page.route('**/api/auth/csrf', (route) =>
    route.fulfill({ json: { token: 'test-only' } }),
  )
  await page.route('**/api/auth/logout', (route) =>
    route.fulfill({ status: 503 }),
  )
  await page.route('**/api/admin/accounts', (route) =>
    route.fulfill({ status: 401 }),
  )
  await page.goto('/admin/accounts/new')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('alert')).toContainText('could not be confirmed')
  await expect(page.getByText(testAdmin.displayName)).toBeVisible()
  await page.getByLabel('Display name').fill('Private Draft')
  await page.getByLabel('Email address').fill('private@example.test')
  for (const label of ['Password', 'Repeat password'])
    await page.getByLabel(label, { exact: true }).fill('Investor!Password123')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('status')).toContainText('session has ended')
  await expect(page.locator('#account-name')).toHaveCount(0)
})
