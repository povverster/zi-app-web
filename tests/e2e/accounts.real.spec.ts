import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { accountResources } from '../../src/i18n/account-resources'
import {
  adminEmail,
  createAccount,
  expectRestricted,
  followNavigation,
  password,
  signIn,
} from '../real-api/accounts'

const newPassword = 'Changed!1' + randomUUID()
const form = (page: Page, name: string) => page.getByRole('form', { name })

async function openAccount(page: Page, email: string) {
  await followNavigation(page, 'Accounts')
  await page.getByRole('link', { name: email }).click()
  await expect(form(page, 'Details and role')).toBeVisible()
}
async function confirmByName(page: Page, action: string, name: string) {
  await page.getByRole('button', { name: action }).click()
  const confirm = form(page, action)
  await confirm.getByRole('textbox').fill(name)
  await confirm.getByRole('button', { name: action }).click()
}
async function expectSignInRefused(page: Page, email: string, secret: string) {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(secret)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Unable to sign in')
}

test('a user changes their own name, email and password; other devices are signed out', async ({
  page,
  browser,
}) => {
  await signIn(page)
  const email = await createAccount(page)
  const userContext = await browser.newContext()
  const otherContext = await browser.newContext()
  const user = await userContext.newPage()
  const other = await otherContext.newPage()
  await signIn(user, email)
  await signIn(other, email)

  await user.getByRole('link', { name: 'Acceptance Investor' }).click()
  const details = form(user, 'Your details')
  await details.getByLabel('Display name').fill('Renamed Investor')
  await details.getByRole('button', { name: 'Save changes' }).click()
  await expect(details.getByRole('status')).toHaveText('Changes saved.')
  await expect(
    user.getByRole('link', { name: 'Renamed Investor' }),
  ).toBeVisible()

  await details.getByLabel('Email address').fill(adminEmail.toUpperCase())
  await details.getByLabel('Current password').fill(password)
  await details.getByRole('button', { name: 'Save changes' }).click()
  await expect(details.getByRole('alert')).toContainText(
    'Another account already uses this email address',
  )
  const newEmail = randomUUID() + '@ziapp-ui.test'
  await details.getByLabel('Email address').fill(newEmail)
  await details.getByLabel('Current password').fill('Incorrect!Password123')
  await details.getByRole('button', { name: 'Save changes' }).click()
  await expect(details.getByRole('alert')).toContainText(
    'current password is not correct',
  )
  await details.getByLabel('Current password').fill(password)
  await details.getByRole('button', { name: 'Save changes' }).click()
  await expect(details.getByRole('status')).toHaveText('Changes saved.')

  await other.reload()
  await expect(other).toHaveURL('/login')
  await signIn(other, newEmail)

  const change = form(user, 'Change password')
  await change.getByLabel('Current password').fill(password)
  await change.getByLabel('New password', { exact: true }).fill(newPassword)
  await change.getByLabel('Repeat new password').fill(newPassword)
  await change.getByRole('button', { name: 'Change password' }).click()
  await expect(change.getByRole('status')).toContainText('Password changed')
  await user.reload()
  await expect(user.getByLabel('Email address')).toHaveValue(newEmail)

  await other.reload()
  await expect(other).toHaveURL('/login')
  await expectSignInRefused(other, newEmail, password)
  await signIn(other, newEmail, newPassword)
  await userContext.close()
  await otherContext.close()
})

test('an administrator sees the version of the running API', async ({
  page,
}) => {
  await signIn(page)
  await followNavigation(page, 'Connection')
  const versions = page.getByRole('region', { name: 'Versions' })
  await expect(versions.getByText(/^\d+\.\d+\.\d+$/)).toHaveCount(2)
})

test('the app opens in the saved language after sign-in, whoever changed it', async ({
  page,
  browser,
}) => {
  await signIn(page)
  const email = await createAccount(page)
  await openAccount(page, email)
  const details = form(page, 'Details and role')
  await expect(details.getByLabel('Preferred language')).toHaveValue('en')
  await details.getByLabel('Preferred language').selectOption('uk')
  await details.getByRole('button', { name: 'Save changes' }).click()
  await expect(details.getByRole('status')).toHaveText('Changes saved.')

  // A new browser shows the sign-in page in its own language.
  const context = await browser.newContext()
  const user = await context.newPage()
  await signIn(user, email)
  const { uk, ru } = accountResources
  await followNavigation(user, uk['acct.title'], 'Меню')
  const own = form(user, uk['acct.details'])
  await user.locator('#my-language').selectOption('ru')
  await own.getByRole('button', { name: uk['acct.save'] }).click()
  await expect(form(user, ru['acct.details']).getByRole('status')).toHaveText(
    ru['acct.saved'],
  )
  await context.close()

  const otherContext = await browser.newContext()
  const other = await otherContext.newPage()
  await signIn(other, email)
  await expect(
    other.getByRole('link', { name: ru['acct.title'], exact: true }),
  ).toBeVisible()
  await otherContext.close()
})

test('a user and an administrator keep their own colors on every device', async ({
  page,
  browser,
}) => {
  const theme = (on: Page) =>
    on.evaluate(() => ({ ...document.documentElement.dataset }))
  async function choose(on: Page, mode: string, color: string) {
    await followNavigation(on, 'My account')
    const look = on.getByRole('region', { name: 'Appearance' })
    const saved = on.waitForResponse('**/api/account/personalization')
    await look.getByRole('button', { name: mode }).click()
    await look.getByRole('button', { name: color }).click()
    expect((await saved).status()).toBe(200)
  }
  // Other tests share the first administrator, so this one gets its own.
  await signIn(page)
  const email = await createAccount(page)
  const admin = await createAccount(page, 'en', 'SuperAdmin')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page, admin)
  await choose(page, 'Light', 'Red')
  const context = await browser.newContext()
  const user = await context.newPage()
  await signIn(user, email)
  expect(await theme(user)).toEqual({})
  await choose(user, 'Dark', 'Blue')
  await user.getByRole('button', { name: 'Sign out' }).click()
  await expect(user).toHaveURL('/login')
  // The browser keeps the last colors.
  expect(await theme(user)).toEqual({ mode: 'Dark', theme: 'blue' })

  // Another device has both choices after signing in, and another change of the account keeps them.
  const otherContext = await browser.newContext()
  const other = await otherContext.newPage()
  await signIn(other, email)
  expect(await theme(other)).toEqual({ mode: 'Dark', theme: 'blue' })
  await followNavigation(other, 'My account')
  const details = form(other, 'Your details')
  await details.getByLabel('Display name').fill('Colorful Investor')
  await details.getByRole('button', { name: 'Save changes' }).click()
  await expect(details.getByRole('status')).toHaveText('Changes saved.')
  expect(await theme(other)).toEqual({ mode: 'Dark', theme: 'blue' })

  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Color theme: Red' }),
  ).toBeVisible()
  expect(await theme(page)).toEqual({ mode: 'Light', theme: 'red' })
  await page.getByRole('button', { name: 'Restore default' }).click()
  await expect.poll(() => theme(page)).toEqual({})
  await context.close()
  await otherContext.close()
})

test('an administrator edits, resets, disables and enables another account', async ({
  page,
  browser,
}) => {
  await signIn(page)
  const email = await createAccount(page)
  const userContext = await browser.newContext()
  const user = await userContext.newPage()
  await signIn(user, email)

  await followNavigation(page, 'Accounts')
  await expect(page.getByRole('main').getByText(adminEmail)).toHaveCount(0)
  await openAccount(page, email)
  const details = form(page, 'Details and role')
  await details.getByLabel('Email address').fill(adminEmail)
  await details.getByRole('button', { name: 'Save changes' }).click()
  await expect(details.getByRole('alert')).toContainText(
    'Another account already uses this email address',
  )
  await details.getByLabel('Email address').fill(email)
  await details.getByLabel('Display name').fill('Managed Investor')
  await details.getByRole('button', { name: 'Save changes' }).click()
  await expect(details.getByRole('status')).toHaveText('Changes saved.')
  await user.reload()
  await expect(
    user.getByRole('link', { name: 'Managed Investor' }),
  ).toBeVisible()

  const access = page.getByRole('region', { name: 'Danger zone' })
  await confirmByName(page, 'Disable account', 'Managed Investor')
  await expect(
    access.getByRole('button', { name: 'Enable account' }),
  ).toBeVisible()
  await user.reload()
  await expect(user).toHaveURL('/login')
  await expectSignInRefused(user, email, password)
  await access.getByRole('button', { name: 'Enable account' }).click()
  await expect(
    access.getByRole('button', { name: 'Disable account' }),
  ).toBeVisible()
  await signIn(user, email)

  const reset = form(page, 'Reset password')
  await reset.getByLabel('New password', { exact: true }).fill(newPassword)
  await reset.getByLabel('Repeat new password').fill(newPassword)
  await reset.getByRole('button', { name: 'Reset password' }).click()
  await expect(reset.getByRole('status')).toContainText('New password saved')
  await user.reload()
  await expect(user).toHaveURL('/login')
  await signIn(user, email, newPassword)

  await details.getByLabel('Role').selectOption('SuperAdmin')
  await details.getByRole('checkbox').check()
  await details.getByRole('button', { name: 'Save changes' }).click()
  await expect(details.getByRole('status')).toHaveText('Changes saved.')
  await user.reload()
  await expect(user).toHaveURL('/login')
  await signIn(user, email, newPassword)
  await user.goto('/portfolios')
  await expectRestricted(user)
  // The new administrator can take the role back from others, never from themselves.
  await user.goto('/admin/accounts')
  await expect(user.getByRole('main').getByText(adminEmail)).toBeVisible()
  await expect(user.getByRole('main').getByText(email)).toHaveCount(0)
  await userContext.close()
})

test('deleting an account removes the person and their portfolios for good', async ({
  page,
  browser,
}) => {
  await signIn(page)
  const email = await createAccount(page)
  const userContext = await browser.newContext()
  const user = await userContext.newPage()
  await signIn(user, email)
  await user.goto('/portfolios/new')
  await user.getByLabel('Portfolio name').fill('Portfolio to delete')
  await user.getByRole('button', { name: 'Create portfolio' }).click()
  await expect(
    user.getByRole('heading', { level: 1, name: 'Portfolio to delete' }),
  ).toBeVisible()
  const portfolioUrl = user.url()

  await openAccount(page, email)
  await confirmByName(page, 'Delete account', 'Acceptance Investor')
  await expect(page).toHaveURL('/admin/accounts')
  // The list can still be loading, and that message is a status too.
  await expect(
    page.getByRole('status').filter({ hasText: 'was deleted' }),
  ).toHaveText('The account “Acceptance Investor” was deleted.')
  await expect(page.getByRole('link', { name: email })).toHaveCount(0)
  await user.reload()
  await expect(user).toHaveURL('/login')
  await expectSignInRefused(user, email, password)

  // The same address can be used again and starts without the old records.
  await page.getByRole('link', { name: 'Create account', exact: true }).click()
  await page.getByLabel('Display name').fill('New Investor')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Repeat password').fill(password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('status')).toContainText(email)
  const newContext = await browser.newContext()
  const newUser = await newContext.newPage()
  await signIn(newUser, email)
  await newUser.goto(portfolioUrl)
  await expect(newUser.getByRole('alert')).toContainText(
    'Portfolio unavailable or not found',
  )
  await newUser.goto('/portfolios')
  await expect(
    newUser.getByText('You have no active portfolios.', { exact: false }),
  ).toBeVisible()
  await userContext.close()
  await newContext.close()
})
