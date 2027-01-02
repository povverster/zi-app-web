import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import type { Account } from '../auth/contracts'
import { createAppI18n } from '../i18n'
import { accountResources } from '../i18n/account-resources'
import { languages } from '../i18n/languages'
import { testAccount, testAdmin } from '../test/accounts'

const other = {
  ...testAccount,
  id: '019a0000-0000-7000-8000-000000000002',
  createdAtUtc: '2026-01-02T12:00:00Z',
}
const otherPath = '/api/admin/accounts/' + other.id
const strong = 'Replacement!Password456'
type Reply = (body: Record<string, unknown>) => Response

function start(
  path: string,
  account: Account,
  replies: Record<string, Reply> = {},
  language: 'en' | 'uk' | 'ru' = 'en',
) {
  const writes: { key: string; body: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/me')) return Response.json(account)
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      const key = (init?.method ?? 'GET') + ' ' + url
      const body = init?.body
        ? (JSON.parse(String(init.body)) as Record<string, unknown>)
        : {}
      if (init?.method) writes.push({ key, body })
      return replies[key]?.(body) ?? new Response(null, { status: 404 })
    }),
  )
  render(
    <I18nextProvider i18n={createAppI18n(language)}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </I18nextProvider>,
  )
  return writes
}
const refuse = (status: number, code: string) => () =>
  Response.json({ code }, { status })
async function retype(field: HTMLElement, value: string) {
  await userEvent.clear(field)
  await userEvent.type(field, value)
}

describe('my account', () => {
  it.each([testAccount, testAdmin])(
    'renames $role without asking for a password and updates the signed-in name',
    async (account) => {
      const writes = start('/', account, {
        'PUT /api/account': (body) => Response.json({ ...account, ...body }),
      })
      await userEvent.click(
        await screen.findByRole('link', { name: account.displayName }),
      )
      const form = within(
        await screen.findByRole('form', { name: 'Your details' }),
      )
      expect(form.queryByLabelText('Current password')).not.toBeInTheDocument()
      await retype(form.getByLabelText('Display name'), ' New Name ')
      await userEvent.click(form.getByRole('button', { name: 'Save changes' }))
      expect(await form.findByRole('status')).toHaveTextContent(
        'Changes saved.',
      )
      expect(screen.getByRole('link', { name: 'New Name' })).toBeVisible()
      expect(writes).toEqual([
        {
          key: 'PUT /api/account',
          body: {
            displayName: 'New Name',
            email: account.email,
            preferredLanguage: 'English',
          },
        },
      ])
    },
  )
  it.each([
    [409, 'EmailTaken', /Another account already uses this email/],
    [400, 'WrongPassword', /current password is not correct/],
    [429, 'TooManyAttempts', /Wait 15 minutes/],
  ])(
    'asks for the password to change the email and explains %s %s',
    async (status, code, message) => {
      const writes = start('/account', testAccount, {
        'PUT /api/account': refuse(status, code),
      })
      const form = within(
        await screen.findByRole('form', { name: 'Your details' }),
      )
      await retype(form.getByLabelText('Email address'), 'new@example.test')
      await userEvent.type(form.getByLabelText('Current password'), strong)
      await userEvent.click(form.getByRole('button', { name: 'Save changes' }))
      expect(await form.findByRole('alert')).toHaveTextContent(message)
      expect(form.getByLabelText('Email address')).toHaveValue(
        'new@example.test',
      )
      expect(form.getByLabelText('Current password')).toHaveValue('')
      expect(writes[0]?.body).toEqual({
        displayName: testAccount.displayName,
        email: 'new@example.test',
        preferredLanguage: 'English',
        currentPassword: strong,
      })
      // Still signed in: a wrong typed password is not an ended session.
      expect(
        screen.getByRole('link', { name: testAccount.displayName }),
      ).toBeVisible()
    },
  )
  it.each([testAccount, testAdmin])(
    'changes the language of $role and shows the page in it at once',
    async (account) => {
      const writes = start('/account', account, {
        'PUT /api/account': (body) => Response.json({ ...account, ...body }),
      })
      const form = within(
        await screen.findByRole('form', { name: 'Your details' }),
      )
      const language = form.getByLabelText('Preferred language')
      expect(language).toHaveValue('en')
      await userEvent.selectOptions(language, 'Українська')
      expect(
        screen.getByRole('heading', { level: 1, name: 'My account' }),
      ).toBeVisible()
      await userEvent.click(form.getByRole('button', { name: 'Save changes' }))
      const t = accountResources.uk
      expect(
        await screen.findByRole('heading', { level: 1, name: t['acct.title'] }),
      ).toBeVisible()
      expect(form.getByRole('status')).toHaveTextContent(t['acct.saved'])
      expect(language).toHaveValue('uk')
      expect(writes[0]?.body).toMatchObject({ preferredLanguage: 'Ukrainian' })
    },
  )
  it('keeps the language of this browser when something else changes', async () => {
    start(
      '/account',
      testAccount,
      {
        'PUT /api/account': (body) =>
          Response.json({ ...testAccount, ...body }),
      },
      'ru',
    )
    const t = accountResources.ru
    const form = within(
      await screen.findByRole('form', { name: t['acct.details'] }),
    )
    await userEvent.click(form.getByRole('button', { name: t['acct.save'] }))
    expect(await form.findByRole('status')).toHaveTextContent(t['acct.saved'])
  })
  it('checks the new password twice before changing it and then clears the fields', async () => {
    const writes = start('/account', testAccount, {
      'POST /api/account/password': () => Response.json(testAccount),
    })
    const form = within(
      await screen.findByRole('form', { name: 'Change password' }),
    )
    const submit = form.getByRole('button', { name: 'Change password' })
    await userEvent.type(form.getByLabelText('Current password'), 'Old!Pass1')
    await userEvent.type(form.getByLabelText('New password'), strong)
    await userEvent.type(
      form.getByLabelText('Repeat new password'),
      strong + 'x',
    )
    await userEvent.click(submit)
    expect(form.getByRole('alert')).toHaveTextContent('do not match')
    expect(writes).toEqual([])
    await retype(form.getByLabelText('Repeat new password'), strong)
    await userEvent.click(submit)
    expect(await form.findByRole('status')).toHaveTextContent(
      'Password changed',
    )
    expect(writes[0]?.body).toEqual({
      currentPassword: 'Old!Pass1',
      newPassword: strong,
    })
    for (const label of [
      'Current password',
      'New password',
      'Repeat new password',
    ])
      expect(form.getByLabelText(label)).toHaveValue('')
  })
})

describe('account management', () => {
  it.each(languages)(
    'lists other accounts with role and status in $code',
    async ({ code }) => {
      const t = accountResources[code]
      start(
        '/admin/accounts',
        testAdmin,
        {
          'GET /api/admin/accounts?page=1&pageSize=20': () =>
            Response.json({
              items: [other, { ...other, id: testAdmin.id, isActive: false }],
              totalCount: 2,
            }),
        },
        code,
      )
      const rows = await screen.findAllByRole('listitem')
      expect(rows).toHaveLength(2)
      expect(rows[0]).toHaveTextContent(other.email)
      expect(rows[0]).toHaveTextContent(t['acct.active'])
      expect(rows[1]).toHaveTextContent(t['acct.disabled'])
      expect(within(rows[0]!).getByRole('link')).toHaveAttribute(
        'href',
        '/admin/accounts/' + other.id,
      )
    },
  )
  it('changes the language of another person, not of this page', async () => {
    const person = { ...other, preferredLanguage: 'Russian' }
    const writes = start('/admin/accounts/' + other.id, testAdmin, {
      ['GET ' + otherPath]: () => Response.json(person),
      ['PUT ' + otherPath]: (body) => Response.json({ ...person, ...body }),
    })
    const form = within(
      await screen.findByRole('form', { name: 'Details and role' }),
    )
    expect(screen.getByText('Account created on Jan 2, 2026')).toBeVisible()
    const language = form.getByLabelText('Preferred language')
    expect(language).toHaveValue('ru')
    await userEvent.selectOptions(language, 'Українська')
    await userEvent.click(form.getByRole('button', { name: 'Save changes' }))
    expect(await form.findByRole('status')).toHaveTextContent('Changes saved.')
    expect(language).toHaveValue('uk')
    expect(writes[0]?.body).toEqual({
      displayName: other.displayName,
      email: other.email,
      role: 'User',
      preferredLanguage: 'Ukrainian',
    })
  })
  it('requires confirmation to make someone an administrator', async () => {
    const writes = start('/admin/accounts/' + other.id, testAdmin, {
      ['GET ' + otherPath]: () => Response.json(other),
      ['PUT ' + otherPath]: (body) => Response.json({ ...other, ...body }),
    })
    const form = within(
      await screen.findByRole('form', { name: 'Details and role' }),
    )
    expect(form.queryByRole('checkbox')).not.toBeInTheDocument()
    await userEvent.selectOptions(form.getByLabelText('Role'), 'SuperAdmin')
    expect(form.getByText(/cannot be opened while they are/)).toBeVisible()
    await userEvent.click(form.getByRole('button', { name: 'Save changes' }))
    expect(writes).toEqual([])
    await userEvent.click(form.getByRole('checkbox'))
    await userEvent.click(form.getByRole('button', { name: 'Save changes' }))
    expect(await form.findByRole('status')).toHaveTextContent('Changes saved.')
    expect(writes[0]?.body).toEqual({
      displayName: other.displayName,
      email: other.email,
      role: 'SuperAdmin',
      preferredLanguage: 'English',
    })
    expect(form.queryByRole('checkbox')).not.toBeInTheDocument()
  })
  it('resets a password and disables and enables the account after confirmation', async () => {
    const writes = start('/admin/accounts/' + other.id, testAdmin, {
      ['GET ' + otherPath]: () => Response.json(other),
      ['POST ' + otherPath + '/password']: () => Response.json(other),
      ['POST ' + otherPath + '/disable']: () =>
        Response.json({ ...other, isActive: false }),
      ['POST ' + otherPath + '/enable']: () => Response.json(other),
    })
    const reset = within(
      await screen.findByRole('form', { name: 'Reset password' }),
    )
    const repeat = reset.getByLabelText('Repeat new password')
    await userEvent.type(reset.getByLabelText('New password'), strong)
    await userEvent.type(repeat, strong + 'x')
    await userEvent.click(reset.getByRole('button', { name: 'Reset password' }))
    expect(reset.getByRole('alert')).toHaveTextContent('do not match')
    expect(writes).toEqual([])
    await retype(repeat, strong)
    await userEvent.click(reset.getByRole('button', { name: 'Reset password' }))
    expect(await reset.findByRole('status')).toHaveTextContent(
      'New password saved',
    )
    expect(reset.getByLabelText('New password')).toHaveValue('')
    expect(repeat).toHaveValue('')

    const zone = within(screen.getByRole('region', { name: 'Danger zone' }))
    await userEvent.click(zone.getByRole('button', { name: 'Disable account' }))
    await userEvent.click(zone.getByRole('button', { name: 'Cancel' }))
    await userEvent.click(zone.getByRole('button', { name: 'Disable account' }))
    const confirm = within(zone.getByRole('form', { name: 'Disable account' }))
    const submit = confirm.getByRole('button', { name: 'Disable account' })
    const typed = confirm.getByRole('textbox')
    expect(typed).toHaveFocus()
    expect(submit).toBeDisabled()
    await userEvent.paste(other.displayName)
    expect(fireEvent.drop(typed)).toBe(false)
    expect(typed).toHaveValue('')
    await userEvent.type(typed, other.displayName.toLowerCase() + '{Enter}')
    expect(submit).toBeDisabled()
    expect(writes).toHaveLength(1)
    await retype(typed, other.displayName)
    await userEvent.click(submit)
    await userEvent.click(
      await zone.findByRole('button', { name: 'Enable account' }),
    )
    expect(
      await zone.findByRole('button', { name: 'Disable account' }),
    ).toBeVisible()
    expect(writes.map((write) => write.key)).toEqual(
      ['/password', '/disable', '/enable'].map(
        (action) => 'POST ' + otherPath + action,
      ),
    )
  })
  it.each(languages)(
    'deletes an account only after its name is typed in $code',
    async ({ code }) => {
      const t = accountResources[code]
      const person = { ...other, displayName: 'Olena  Example' }
      const writes = start(
        '/admin/accounts/' + other.id,
        testAdmin,
        {
          ['GET ' + otherPath]: () => Response.json(person),
          ['POST ' + otherPath + '/delete']: () =>
            new Response(null, { status: 204 }),
          'GET /api/admin/accounts?page=1&pageSize=20': () =>
            Response.json({ items: [], totalCount: 0 }),
        },
        code,
      )
      const button = { name: t['acct.delete'] }
      await userEvent.click(await screen.findByRole('button', button))
      const form = within(screen.getByRole('form', button))
      expect(form.getByText(new RegExp(other.email))).toBeVisible()
      await userEvent.type(form.getByRole('textbox'), 'Olena{Enter}')
      expect(form.getByRole('button', button)).toBeDisabled()
      expect(writes).toEqual([])
      await userEvent.type(form.getByRole('textbox'), ' Example')
      await userEvent.click(form.getByRole('button', button))
      const notice = await screen.findByRole('status')
      expect(notice.textContent).toBe(
        t['acct.deleted'].replace('{{name}}', person.displayName),
      )
      expect(screen.getByRole('main')).toHaveFocus()
      expect(
        screen.getByRole('heading', { level: 1, name: t['acct.listTitle'] }),
      ).toBeVisible()
      expect(writes).toEqual([
        {
          key: 'POST ' + otherPath + '/delete',
          body: { confirmName: 'Olena Example' },
        },
      ])
    },
  )
  it.each([
    [refuse(400, 'NameMismatch'), 'Nothing was deleted'],
    [refuse(404, ''), 'This account was not found'],
  ])('stays on the page when deleting is refused', async (reply, message) => {
    start('/admin/accounts/' + other.id, testAdmin, {
      ['GET ' + otherPath]: () => Response.json(other),
      ['POST ' + otherPath + '/delete']: reply,
    })
    const button = { name: 'Delete account' }
    await userEvent.click(await screen.findByRole('button', button))
    const form = within(screen.getByRole('form', button))
    await userEvent.type(form.getByRole('textbox'), other.displayName)
    await userEvent.click(form.getByRole('button', button))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(
      screen.getByRole('heading', { level: 1, name: other.displayName }),
    ).toBeVisible()
  })
  it.each([
    [refuse(409, 'OwnAccount'), 'Change it under My account'],
    [refuse(404, ''), 'This account was not found'],
  ])('explains an account that cannot be managed', async (reply, message) => {
    start('/admin/accounts/' + other.id, testAdmin, {
      ['GET ' + otherPath]: reply,
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })
})
