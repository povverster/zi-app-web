import { expect, test } from '@playwright/test'
import { signIn, createAccount, expectRestricted } from '../real-api/accounts'

test('portfolio lifecycle persists across reloads and administrators cannot use portfolios', async ({
  page,
}) => {
  await signIn(page)
  const email = await createAccount(page)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page, email)
  await page.getByRole('link', { name: 'Open portfolios' }).click()
  await expect(
    page.getByText('You have no active portfolios.', { exact: false }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Create portfolio' }).click()
  await page.getByLabel('Portfolio name').fill('  Retirement  ')
  await page.getByRole('button', { name: 'Create portfolio' }).click()
  await expect(
    page.getByRole('heading', { name: 'Retirement', exact: true }),
  ).toBeVisible()
  const detailUrl = page.url()
  await page.getByRole('button', { name: 'Rename portfolio' }).click()
  await page.getByLabel('Portfolio name').fill('Long term')
  await page.getByRole('button', { name: 'Save name' }).click()
  await expect(
    page.getByRole('heading', { name: 'Long term', exact: true }),
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'Long term', exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Archive portfolio' }).click()
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByText('Archived', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Archive portfolio' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  await expect(page.getByText('Archived', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'All portfolios', exact: true }).click()
  await expect(
    page.getByText('You have no active portfolios.', { exact: false }),
  ).toBeVisible()
  await page.getByLabel('Include archived portfolios').click()
  await expect(page.getByLabel('Include archived portfolios')).toBeChecked()
  await expect(page.getByRole('link', { name: /Long term/ })).toBeVisible()
  await page.getByRole('link', { name: 'Create portfolio' }).click()
  await page.getByLabel('Portfolio name').fill('Long term')
  await page.getByRole('button', { name: 'Create portfolio' }).click()
  await expect(page.getByRole('alert')).toContainText(
    'already have a portfolio',
  )
  await page.goto(detailUrl)
  await page.getByRole('button', { name: 'Restore portfolio' }).click()
  await page.getByRole('button', { name: 'Confirm' }).click()
  const archive = page.getByRole('button', { name: 'Archive portfolio' })
  await expect(archive).toBeVisible()
  await page.reload()
  await expect(archive).toBeVisible()
  await expect(page.getByText('Archived', { exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'All portfolios', exact: true }).click()
  await expect(page.getByRole('link', { name: /Long term/ })).toBeVisible()

  // Switch to the administrator in the same browser. Administration accounts
  // have no portfolios and cannot open anyone else's.
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page)
  await page.goto('/portfolios')
  await expectRestricted(page)
  await expect(page.getByRole('link', { name: 'Portfolios' })).toHaveCount(0)
  await page.goto(detailUrl)
  await expectRestricted(page)
  await expect(page.getByText('Long term')).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Rename portfolio' }),
  ).toHaveCount(0)
  const apiPath = '/api' + new URL(detailUrl).pathname
  const statuses = await page.evaluate(async (path) => {
    const { token } = await (await fetch('/api/auth/csrf')).json()
    const headers = {
      'X-CSRF-TOKEN': token,
      'Content-Type': 'application/json',
    }
    const rename = await fetch(path, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ name: 'Different name' }),
    })
    const archive = await fetch(path + '/archive', { method: 'POST', headers })
    const restore = await fetch(path + '/restore', { method: 'POST', headers })
    const create = await fetch('/api/portfolios', {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: 'Admin portfolio' }),
    })
    return [rename.status, archive.status, restore.status, create.status]
  }, apiPath)
  expect(statuses).toEqual([403, 403, 403, 403])
})
