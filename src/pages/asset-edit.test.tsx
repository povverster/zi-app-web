import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import { createAppI18n } from '../i18n'
import { testAccount, testAdmin } from '../test/accounts'

const asset = {
  id: '019a0000-0000-7000-8000-000000000003',
  symbol: 'DEMO',
  exchangeCode: 'TEST',
  name: 'Demo Company',
  type: 'Stock',
  currencyCode: 'USD',
  isin: null as string | null,
}
const api = '/api/instruments/' + asset.id
const editPath = '/instruments/' + asset.id + '/edit'

function start({
  account = testAdmin as typeof testAdmin | typeof testAccount,
  path = editPath,
  save = () => Response.json(asset),
  signedIn = true,
} = {}) {
  const writes: { url: string; method: string; body: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (url.endsWith('/login')) signedIn = true
      if (!signedIn) return new Response(null, { status: 401 })
      if (/\/(me|login)$/.test(url)) return Response.json(account)
      if (init?.method) {
        const body: unknown = JSON.parse(String(init.body))
        writes.push({ url, method: init.method, body })
        return save()
      }
      if (url === api) return Response.json(asset)
      return Response.json({ items: [], page: 1, pageSize: 20, totalCount: 0 })
    }),
  )
  render(
    <I18nextProvider i18n={createAppI18n('en')}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </I18nextProvider>,
  )
  return writes
}
async function replace(label: string, value: string) {
  const input = screen.getByLabelText(label)
  await userEvent.clear(input)
  if (value) await userEvent.type(input, value)
  return input
}
const save = () =>
  userEvent.click(screen.getByRole('button', { name: 'Save asset' }))

describe('asset editing', () => {
  it('opens from the asset, sends the corrected details and returns', async () => {
    const writes = start({ path: '/instruments/' + asset.id + '/splits' })
    await userEvent.click(
      await screen.findByRole('link', { name: 'Edit asset' }),
    )
    expect(await screen.findByLabelText('Symbol')).toHaveValue('DEMO')
    expect(document.title).toBe('Edit asset · ZiApp')
    // A code outside the list stays selected until the administrator changes it.
    expect(screen.getByLabelText('Exchange code')).toHaveValue('TEST')
    expect(screen.getByLabelText('Instrument type')).toHaveValue('Stock')
    await replace('Symbol', ' brk.b ')
    await replace('Instrument name', 'Corrected Fund')
    await userEvent.selectOptions(
      screen.getByLabelText('Exchange code'),
      'NYSE',
    )
    await userEvent.selectOptions(
      screen.getByLabelText('Instrument type'),
      'Etf',
    )
    await replace('ISIN (optional)', 'US0378331005')
    await save()
    expect(
      await screen.findByText('No split records on this page.'),
    ).toBeVisible()
    expect(writes).toEqual([
      {
        url: api,
        method: 'PUT',
        body: {
          symbol: 'brk.b',
          exchangeCode: 'NYSE',
          name: 'Corrected Fund',
          type: 'Etf',
          isin: 'US0378331005',
        },
      },
    ])
  })
  it.each([
    ['Symbol', 'V\u041E\u041E'],
    ['Symbol', 'DE MO'],
    ['Instrument name', 'V\u0430nguard'],
    ['ISIN (optional)', 'US0378331006'],
  ])('does not send a wrong value in %s', async (label, value) => {
    const writes = start()
    await screen.findByLabelText('Symbol')
    const input = await replace(label, value)
    expect(input).toBeInvalid()
    await save()
    expect(writes).toEqual([])
    // Correcting the value must also clear the earlier message.
    await replace(label, label.startsWith('ISIN') ? '' : 'DEMO')
    expect(input).toBeValid()
    await save()
    expect(writes).toHaveLength(1)
  })
  it.each([
    [
      { code: 'Duplicate' },
      409,
      'Another asset already has this symbol or ISIN. Nothing was saved.',
    ],
    [
      { code: 'InvalidInput' },
      400,
      'Check the symbol, name, exchange, type and ISIN. Nothing was saved.',
    ],
    [
      {},
      500,
      'The request could not be confirmed. Check the asset before trying again.',
    ],
  ])('keeps the typed details after %o', async (problem, status, message) => {
    start({ save: () => Response.json(problem, { status }) })
    await screen.findByLabelText('Symbol')
    await replace('Instrument name', 'Typed name')
    await save()
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByLabelText('Instrument name')).toHaveValue('Typed name')
  })
  it('is hidden from and refused to regular users', async () => {
    start({
      account: testAccount,
      path: '/instruments/' + asset.id + '/splits',
    })
    expect(
      await screen.findByText('No split records on this page.'),
    ).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Edit asset' })).toBeNull()
  })
  it('does not open for regular users by its address', async () => {
    start({ account: testAccount })
    expect(
      await screen.findByRole('heading', { name: 'Access restricted' }),
    ).toBeVisible()
    expect(screen.queryByLabelText('Symbol')).toBeNull()
  })
  it('returns an administrator to this page after signing in', async () => {
    start({ signedIn: false })
    await userEvent.type(
      await screen.findByLabelText('Email address'),
      testAdmin.email,
    )
    await userEvent.type(screen.getByLabelText('Password'), 'Any!Password123')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByLabelText('Symbol')).toHaveValue('DEMO')
  })
})
