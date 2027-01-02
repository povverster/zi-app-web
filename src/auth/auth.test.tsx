import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from './provider'
import { createAppI18n } from '../i18n'
import { resources } from '../i18n/resources'
import { languages, type Language } from '../i18n/languages'
import { testAccount, testAdmin } from '../test/accounts'

function renderApp(path = '/', language: Language = 'en') {
  return render(
    <I18nextProvider i18n={createAppI18n(language)}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </I18nextProvider>,
  )
}
describe('authentication screens', () => {
  it.each(languages)(
    'shows translated login after anonymous restoration in $code',
    async ({ code }) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(null, { status: 401 })),
      )
      renderApp('/', code)
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: resources[code].translation['auth.title'],
        }),
      ).toBeVisible()
      expect(
        screen.queryByRole('link', { name: /register/i }),
      ).not.toBeInTheDocument()
    },
  )
  it('keeps protected content hidden while restoring and offers retry on network failure', async () => {
    let finish: ((response: Response) => void) | undefined
    const fetcher = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve
        }),
    )
    vi.stubGlobal('fetch', fetcher)
    renderApp()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Checking your session',
    )
    expect(screen.queryByText(testAccount.displayName)).not.toBeInTheDocument()
    await act(async () => finish?.(new Response(null, { status: 503 })))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'could not be confirmed',
    )
    fetcher.mockImplementation(async () => Response.json(testAccount))
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText(testAccount.displayName)).toBeVisible()
  })
  it('shows safe failed-login text and clears the password', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) =>
        path.endsWith('/csrf')
          ? Response.json({ token: 'token' })
          : new Response(null, { status: 401 }),
      ),
    )
    renderApp('/login')
    await screen.findByRole('form')
    await userEvent.type(
      screen.getByLabelText('Email address'),
      'user@example.test',
    )
    await userEvent.type(screen.getByLabelText('Password'), 'Wrong!Password123')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'temporarily locked',
    )
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })
  it('hides admin navigation and refuses direct access for a regular user', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(testAccount)),
    )
    renderApp('/admin/accounts')
    expect(
      await screen.findByRole('heading', { name: 'Access restricted' }),
    ).toBeVisible()
    expect(
      screen.queryByRole('link', { name: 'Accounts' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })
  it.each(languages)(
    'gives an administrator only administration links in $code',
    async ({ code }) => {
      const t = resources[code].translation
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json(testAdmin)),
      )
      renderApp('/', code)
      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: t['admin.title'],
        }),
      ).toBeVisible()
      const nav = within(screen.getByRole('navigation'))
      expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual([
        t['nav.overview'],
        t['hs.splits'],
        t['acct.title'],
        t['nav.system'],
        t['accounts.nav'],
        t['pa.title'],
      ])
    },
  )
  it('keeps the connection check out of the menu of a user but open by its address', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(testAccount)),
    )
    renderApp('/connection')
    expect(
      await screen.findByRole('button', { name: 'Check connection' }),
    ).toBeVisible()
    const nav = within(screen.getByRole('navigation'))
    expect(nav.getByRole('link', { name: 'Overview' })).toBeVisible()
    expect(nav.queryByRole('link', { name: 'Connection' })).toBeNull()
    expect(nav.queryByRole('link', { name: 'Freedom24 prices' })).toBeNull()
  })
  it('gives a visitor no menu, and a link to sign in only on other pages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 401 })),
    )
    const links = () =>
      screen.getAllByRole('link').map((link) => link.getAttribute('href'))
    renderApp('/connection')
    expect(
      await screen.findByRole('button', { name: 'Check connection' }),
    ).toBeVisible()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(links()).toEqual(['#main-content', '/', '/login'])
    await userEvent.click(screen.getByRole('link', { name: 'Sign in' }))
    expect(await screen.findByRole('form')).toBeVisible()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(links()).toEqual(['#main-content', '/'])
  })
  it.each([
    '/portfolios',
    '/portfolios/new',
    '/portfolios/' + testAccount.id,
    '/portfolios/' + testAccount.id + '/trades',
    '/portfolios/' + testAccount.id + '/cash',
    '/portfolios/' + testAccount.id + '/holdings',
    '/portfolios/' + testAccount.id + '/dividends',
    '/portfolios/' + testAccount.id + '/tax-report',
    '/tax-settings',
    '/tax-report',
  ])('refuses %s for an administrator', async (path) => {
    const fetcher = vi.fn(async () => Response.json(testAdmin))
    vi.stubGlobal('fetch', fetcher)
    renderApp(path)
    expect(
      await screen.findByRole('heading', { name: 'Access restricted' }),
    ).toBeVisible()
    expect(
      screen.getByText(/Administrators do not have portfolios/),
    ).toBeVisible()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
  it.each([
    [testAdmin, 'Manage ZiApp.'],
    [testAccount, 'Portfolios'],
  ])(
    'after login from a portfolio link, sends %o to a page for that role',
    async (account, heading) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async (path: string) => {
          if (path.endsWith('/me')) return new Response(null, { status: 401 })
          if (path.endsWith('/csrf')) return Response.json({ token: 'fresh' })
          if (path.endsWith('/login')) return Response.json(account)
          return Response.json({
            items: [],
            page: 1,
            pageSize: 20,
            totalCount: 0,
          })
        }),
      )
      renderApp('/portfolios')
      await screen.findByRole('form')
      await userEvent.type(
        screen.getByLabelText('Email address'),
        'user@example.test',
      )
      await userEvent.type(
        screen.getByLabelText('Password'),
        'Investor!Password123',
      )
      await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
      expect(
        await screen.findByRole('heading', { level: 1, name: heading }),
      ).toBeVisible()
    },
  )
  it('returns a regular user to overview after login from an admin deep link', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path.endsWith('/me')) return new Response(null, { status: 401 })
        if (path.endsWith('/csrf')) return Response.json({ token: 'fresh' })
        return Response.json(testAccount)
      }),
    )
    renderApp('/admin/accounts/new')
    await screen.findByRole('form')
    await userEvent.type(
      screen.getByLabelText('Email address'),
      'user@example.test',
    )
    await userEvent.type(
      screen.getByLabelText('Password'),
      'Investor!Password123',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Overview' }),
    ).toBeVisible()
    expect(
      screen.queryByRole('heading', { name: 'Access restricted' }),
    ).not.toBeInTheDocument()
  })
  it('creates an account with explicit language and clears credentials without replacing the administrator', async () => {
    const fetcher = vi.fn(async (path: string) => {
      if (path.endsWith('/me')) return Response.json(testAdmin)
      if (path.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      return Response.json(
        { ...testAccount, preferredLanguage: 'Ukrainian' },
        { status: 201 },
      )
    })
    vi.stubGlobal('fetch', fetcher)
    renderApp('/admin/accounts/new')
    await screen.findByRole('form')
    await userEvent.type(screen.getByLabelText('Display name'), 'Test Investor')
    await userEvent.type(
      screen.getByLabelText('Email address'),
      'user@example.test',
    )
    await userEvent.type(
      screen.getByLabelText('Password'),
      'Investor!Password123',
    )
    await userEvent.type(
      screen.getByLabelText('Repeat password'),
      'Investor!Password12',
    )
    await userEvent.selectOptions(
      screen.getByLabelText('Preferred language'),
      'uk',
    )
    const submit = screen.getByRole('button', { name: 'Create account' })
    await userEvent.click(submit)
    expect(screen.getByRole('alert')).toHaveTextContent('do not match')
    expect(screen.getByLabelText('Repeat password')).toHaveFocus()
    expect(fetcher).not.toHaveBeenCalledWith(
      '/api/admin/accounts',
      expect.anything(),
    )
    await userEvent.type(screen.getByLabelText('Repeat password'), '3')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await userEvent.click(submit)
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Account created',
    )
    expect(screen.getByLabelText('Password')).toHaveValue('')
    expect(screen.getByLabelText('Repeat password')).toHaveValue('')
    expect(screen.getByText(testAdmin.displayName)).toBeVisible()
    expect(fetcher).toHaveBeenCalledWith(
      '/api/admin/accounts',
      expect.objectContaining({
        body: JSON.stringify({
          email: 'user@example.test',
          displayName: 'Test Investor',
          password: 'Investor!Password123',
          role: 'User',
          preferredLanguage: 'Ukrainian',
        }),
        headers: expect.objectContaining({ 'X-CSRF-TOKEN': 'fresh' }),
      }),
    )
  })
  it('shows explicit confirmation for creating an administrator', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(testAdmin)),
    )
    renderApp('/admin/accounts/new')
    await screen.findByRole('form')
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'SuperAdmin')
    expect(screen.getByRole('checkbox')).toBeRequired()
    expect(screen.getByRole('checkbox')).not.toBeChecked()
  })
  it('clears protected form contents when a write returns 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (path: string) => {
        if (path.endsWith('/me')) return Response.json(testAdmin)
        if (path.endsWith('/csrf')) return Response.json({ token: 'fresh' })
        return new Response(null, { status: 401 })
      }),
    )
    renderApp('/admin/accounts/new')
    await screen.findByRole('form')
    await userEvent.type(screen.getByLabelText('Display name'), 'Private Draft')
    await userEvent.type(
      screen.getByLabelText('Email address'),
      'private@example.test',
    )
    for (const label of ['Password', 'Repeat password'])
      await userEvent.type(screen.getByLabelText(label), 'Investor!Password123')
    await userEvent.click(
      screen.getByRole('button', { name: 'Create account' }),
    )
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'Welcome back.',
      ),
    )
    expect(screen.queryByDisplayValue('Private Draft')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('session has ended')
  })
})
