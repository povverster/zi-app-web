import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { resources } from '../../src/i18n/resources'
import { languages } from '../../src/i18n/languages'
import { testAccount, testAdmin } from '../../src/test/accounts'

const people = [
  ['Olena Example', 'olena@example.test', 'User', true, 'Ukrainian'],
  ['Marta Sample', 'marta@example.test', 'User', false, 'English'],
  [
    'Backup Administrator',
    'backup@example.test',
    'SuperAdmin',
    true,
    'Russian',
  ],
].map(([displayName, email, role, isActive, preferredLanguage], index) => ({
  id: '019a0000-0000-7000-8000-00000000001' + index,
  displayName,
  email,
  role,
  isActive,
  preferredLanguage,
  createdAtUtc: '2026-0' + (index + 1) + '-15T12:00:00Z',
}))

async function expectUsable(page: Page) {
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

test('my account is reachable from the signed-in name, translated and accessible', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAccount }),
  )
  await page.goto('/')
  await page.getByRole('link', { name: testAccount.displayName }).click()
  await expect(page).toHaveURL('/account')
  await page.locator('#my-email').fill('new@example.test')
  for (const language of languages) {
    const t = resources[language.code].translation
    await page.locator('#language').selectOption(language.code)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t['acct.title'],
    )
    await expect(page.locator('.session-strip')).toContainText(
      t['auth.yourRole'] + ' ' + t['accounts.user'],
    )
    await expect(page.locator('#email-password')).toBeVisible()
    await expectUsable(page)
    await page.screenshot({
      path: info.outputPath('my-account-' + language.code + '.png'),
      fullPage: true,
    })
  }
  await page.setViewportSize({ width: 320, height: 850 })
  await expectUsable(page)
})

test('account list and management are translated and accessible', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAdmin }),
  )
  // Contrast is checked right after a click, so do not measure a fading button.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/admin/accounts?*', (route) =>
    route.fulfill({ json: { items: people, totalCount: people.length } }),
  )
  await page.route('**/api/admin/accounts/' + people[0]!.id, (route) =>
    route.fulfill({ json: people[0] }),
  )
  await page.goto('/admin/accounts')
  for (const language of languages) {
    const t = resources[language.code].translation
    await page.locator('#language').selectOption(language.code)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t['acct.listTitle'],
    )
    await expect(page.getByText(t['acct.disabled'])).toBeVisible()
    await expectUsable(page)
    // One line for each person on the desktop, two on a phone.
    const phone = info.project.name === 'mobile-chromium'
    for (const row of await page.locator('.portfolio-list a').all())
      expect((await row.boundingBox())!.height).toBeLessThan(phone ? 100 : 50)
    await page.screenshot({
      path: info.outputPath('account-list-' + language.code + '.png'),
      fullPage: true,
    })
    await page.getByRole('link', { name: 'Olena Example' }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Olena Example' }),
    ).toBeVisible()
    await page.locator('#account-role').selectOption('SuperAdmin')
    await expect(page.getByText(t['acct.toAdmin'])).toBeVisible()
    await page.getByRole('button', { name: t['acct.disable'] }).click()
    await expectUsable(page)
    await page.getByRole('button', { name: t['acct.delete'] }).click()
    const confirm = page.getByRole('form', { name: t['acct.delete'] })
    const submit = confirm.getByRole('button', { name: t['acct.delete'] })
    await expect(submit).toBeDisabled()
    await expectUsable(page)
    // Put the name on the clipboard through another field, then try to paste it.
    await page.locator('#account-name').press('ControlOrMeta+a')
    await page.locator('#account-name').press('ControlOrMeta+c')
    await page.locator('#reset-password').press('ControlOrMeta+v')
    await expect(page.locator('#reset-password')).toHaveValue('Olena Example')
    await page.locator('#reset-password').fill('')
    await confirm.getByRole('textbox').press('ControlOrMeta+v')
    await expect(confirm.getByRole('textbox')).toHaveValue('')
    await expect(submit).toBeDisabled()
    await confirm.getByRole('textbox').fill('Olena Example')
    await expect(submit).toBeEnabled()
    await expectUsable(page)
    await page.screenshot({
      path: info.outputPath('account-manage-' + language.code + '.png'),
      fullPage: true,
    })
    await page.getByRole('link', { name: t['acct.all'] }).click()
  }
  await page.setViewportSize({ width: 320, height: 850 })
  await expectUsable(page)
  await page.getByRole('link', { name: 'Olena Example' }).click()
  await expect(page.locator('#account-role')).toBeVisible()
  await page
    .getByRole('button', { name: resources.ru.translation['acct.delete'] })
    .click()
  await expectUsable(page)
})

test('creating an account needs the password twice and leaves room beside dropdown arrows', async ({
  page,
}, info) => {
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: testAdmin }),
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/admin/accounts/new')
  for (const language of languages) {
    const t = resources[language.code].translation
    await page.locator('#language').selectOption(language.code)
    await page.locator('#account-name').fill('Olena Example')
    await page.locator('#account-email').fill('olena@example.test')
    await page
      .getByLabel(t['auth.password'], { exact: true })
      .fill('Investor!Password123')
    await page
      .getByLabel(t['accounts.repeatPassword'], { exact: true })
      .fill('Investor!Password12')
    await page.getByRole('button', { name: t['accounts.create'] }).click()
    await expect(page.getByRole('alert')).toHaveText(t['acct.mismatch'])
    await expectUsable(page)
    // The arrow is a background image, so its position and the padding are ours.
    for (const id of ['#account-role', '#account-language']) {
      await expect(page.locator(id)).toHaveCSS('appearance', 'none')
      await expect(page.locator(id)).toHaveCSS('padding-right', '40px')
      await expect(page.locator(id)).toHaveCSS(
        'background-position',
        'calc(100% - 12px) 50%',
      )
    }
    await page.screenshot({
      path: info.outputPath('create-account-' + language.code + '.png'),
      fullPage: true,
    })
  }
  await page.setViewportSize({ width: 320, height: 850 })
  await expectUsable(page)
})
