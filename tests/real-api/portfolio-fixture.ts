import { expect, type Page } from '@playwright/test'
import { signIn } from './accounts'

export async function post(page: Page, path: string, body?: unknown) {
  return page.evaluate(
    async ({ path, body }) => {
      const { token } = await (await fetch('/api/auth/csrf')).json()
      const response = await fetch('/api' + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token },
        body: JSON.stringify(body),
      })
      return {
        status: response.status,
        data: await response.json().catch(() => null),
      }
    },
    { path, body },
  )
}
export async function switchTo(page: Page, email?: string) {
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL('/login')
  await signIn(page, email)
}
