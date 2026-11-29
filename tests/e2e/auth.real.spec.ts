import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'

const adminEmail = 'admin@ziapp-ui.test'
const password = process.env.ZIAPP_TEST_PASSWORD!
async function signIn(page: Page, email = adminEmail) {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL('/')
}
async function createAccount(page: Page, language = 'en', role = 'User') {
  const email = randomUUID() + '@ziapp-ui.test'
  await page.goto('/admin/accounts')
  await page.getByLabel('Display name').fill('Acceptance Investor')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByLabel('Preferred language').selectOption(language)
  await page.getByLabel('Role', { exact: true }).selectOption(role)
  if (role === 'SuperAdmin') await page.getByRole('checkbox').check()
  await page
    .getByRole('button', { name: 'Create account', exact: true })
    .click()
  await expect(page.getByRole('status')).toContainText('Account created')
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('')
  return email
}
test('real cookie/CSRF, admin provisioning, restore, user denial, expiry and logout', async ({
  page,
  context,
}) => {
  await page.goto('/login')
  // Login is rejected without CSRF; no browser-stored token is substituted.
  expect(
    await page.evaluate(
      async (credentials) =>
        (
          await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials),
          })
        ).status,
      { email: adminEmail, password },
    ),
  ).toBe(400)
  await signIn(page)
  const authCookie = (await context.cookies()).find(
    (cookie) => cookie.name === 'ziapp.auth',
  )
  expect(authCookie).toMatchObject({ httpOnly: true, sameSite: 'Strict' })
  expect(await page.evaluate(() => document.cookie)).not.toContain('ziapp.auth')
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([
    'ziapp.language',
  ])
  await page.reload()
  await expect(page.getByText('UI Test Administrator')).toBeVisible()
  const email = await createAccount(page)
  // The real admin POST, not merely navigation, must require CSRF.
  expect(
    await page.evaluate(
      async () =>
        (
          await fetch('/api/admin/accounts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: '{}',
          })
        ).status,
    ),
  ).toBe(400)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  expect(
    (await context.cookies()).some((cookie) => cookie.name === 'ziapp.auth'),
  ).toBe(false)
  await signIn(page, email)
  await page.goto('/admin/accounts')
  await expect(
    page.getByRole('heading', { name: 'Access restricted' }),
  ).toBeVisible()
  expect(
    await page.evaluate(async () => {
      const { token } = await (await fetch('/api/auth/csrf')).json()
      return (
        await fetch('/api/admin/accounts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': token,
          },
          body: '{}',
        })
      ).status
    }),
  ).toBe(403)
  await page.goto('/')
  await expect(page.getByText('Acceptance Investor')).toBeVisible()
  await context.clearCookies({ name: 'ziapp.auth' }) // Simulate browser expiry, not server clock manipulation.
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('status')).toContainText('session has ended')
})

test('new super admin can provision; preferred language applies; duplicate email is safe', async ({
  page,
}) => {
  await signIn(page)
  const admin = await createAccount(page, 'uk', 'SuperAdmin')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page, admin)
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  await page.locator('#language').selectOption('en')
  const email = await createAccount(page, 'ru')
  await page.getByLabel('Display name').fill('Duplicate')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page
    .getByRole('button', { name: 'Create account', exact: true })
    .click()
  await expect(page.getByRole('alert')).toContainText(
    'email may already be in use',
  )
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page, email)
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
})

test('inactive and locked accounts show generic login failure without exposing which condition', async ({
  page,
}) => {
  await signIn(page)
  const email = await createAccount(page)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  // Mutate only the labelled disposable fixture, never the user's DB.
  const container = process.env.ZIAPP_TEST_CONTAINER!
  expect(container).toMatch(/^[a-f0-9]{64}$/)
  const label = execFileSync(
    'docker',
    [
      'inspect',
      '--format',
      '{{index .Config.Labels "ziapp.auth-test"}}',
      container,
    ],
    { encoding: 'utf8', windowsHide: true },
  ).trim()
  expect(label).toMatch(/^[a-f0-9-]{36}$/)
  const sql = (statement: string) =>
    execFileSync(
      'docker',
      [
        'exec',
        container,
        'psql',
        '-U',
        'ziapp_test',
        '-d',
        'ziapp_auth_tests',
        '-c',
        statement,
      ],
      { windowsHide: true, stdio: 'ignore' },
    )
  // Email is generated here from a UUID, never from a user-supplied SQL string.
  sql(
    "UPDATE user_accounts SET is_active = false WHERE email = '" + email + "';",
  )
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText(
    'inactive or temporarily locked',
  )
  sql(
    "UPDATE user_accounts SET is_active = true WHERE email = '" +
      email +
      "'; UPDATE auth_users SET lockout_end = NOW() + INTERVAL '15 minutes', lockout_enabled = true WHERE email = '" +
      email +
      "';",
  )
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText(
    'inactive or temporarily locked',
  )
  await expect(page).toHaveURL('/login')
})

test('wrong password and invalid CSRF cannot establish a session', async ({
  page,
  context,
}) => {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(adminEmail)
  await page
    .getByLabel('Password', { exact: true })
    .fill('Incorrect!Password123')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Unable to sign in')
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('')
  expect(
    await page.evaluate(
      async (credentials) =>
        (
          await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRF-TOKEN': 'invalid',
            },
            body: JSON.stringify(credentials),
          })
        ).status,
      { email: adminEmail, password },
    ),
  ).toBe(400)
  expect(
    (await context.cookies()).some((cookie) => cookie.name === 'ziapp.auth'),
  ).toBe(false)
  await signIn(page)
})

test('logout in another tab clears account access after server revalidation', async ({
  page,
  context,
}) => {
  await signIn(page)
  const other = await context.newPage()
  await other.goto('/admin/accounts')
  await expect(other.getByRole('form')).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(other).toHaveURL('/login')
  await expect(other.getByRole('status')).toContainText('session has ended')
  await other.close()
})
