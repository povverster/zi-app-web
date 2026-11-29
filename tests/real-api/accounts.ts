import { expect, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

export const adminEmail = 'admin@ziapp-ui.test'
export const password = process.env.ZIAPP_TEST_PASSWORD!
export async function signIn(page: Page, email = adminEmail) {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page).toHaveURL('/')
}
export async function createAccount(
  page: Page,
  language = 'en',
  role = 'User',
) {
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
