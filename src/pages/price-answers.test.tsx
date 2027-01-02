import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import { createAppI18n } from '../i18n'
import { testAccount } from '../test/accounts'

const asked = '2025-12-30T22:15:04Z'
const asset = (symbol: string, change = {}) => ({
  symbol,
  pricesThrough: '2025-12-30',
  isOld: false,
  error: null,
  askedAtUtc: asked,
  ...change,
})
const state = {
  checkedAtUtc: asked,
  requests: 12,
  failed: 2,
  assets: [
    asset('SP500.IDX'),
    asset('DEMO.US'),
    asset('GONE.US', {
      pricesThrough: null,
      isOld: true,
      error: 'UnknownSymbol',
      askedAtUtc: null,
    }),
  ],
}
const answer = (n: number, change = {}) => ({
  id: '019a0000-0000-7000-8000-' + String(n).padStart(12, '0'),
  symbol: 'DEMO.US',
  askedAtUtc: asked,
  fromDay: '2025-12-16',
  milliseconds: 1250,
  httpStatus: 200,
  error: null,
  days: 9,
  ...change,
})
const answers = {
  items: [
    answer(2),
    answer(1, { httpStatus: 403, error: 'Unavailable', days: 0 }),
  ],
  page: 1,
  pageSize: 20,
  totalCount: 45,
  symbols: ['DEMO.US', 'GONE.US', 'SP500.IDX'],
  since: '2025-11-02T09:00:00Z',
}

function start({ role = 'SuperAdmin', path = '/admin/prices' } = {}) {
  const queries: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      const url = new URL(input, 'http://localhost')
      switch (url.pathname) {
        case '/api/auth/me':
          return Response.json({ ...testAccount, role })
        case '/api/market-prices/problems':
          return Response.json([
            { symbol: 'GONE.US', reason: 'UnknownSymbol', pricesThrough: null },
          ])
        case '/api/market-prices/state':
          return Response.json(state)
        case '/api/market-prices/answers':
          queries.push(url.search)
          return Response.json(
            url.searchParams.has('outcome')
              ? { ...answers, items: [], totalCount: 0 }
              : answers,
          )
        default:
          return new Response(null, { status: 404 })
      }
    }),
  )
  render(
    <I18nextProvider i18n={createAppI18n('en')}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </AuthProvider>
    </I18nextProvider>,
  )
  return queries
}
const rows = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent).join(' | '))

afterEach(() => vi.unstubAllGlobals())

describe('answers of the price source', () => {
  it('shows each asset, problems first, and opens its requests', async () => {
    const queries = start()
    expect(await screen.findByText('2 of 3')).toBeVisible()
    expect(screen.getByText('10 of 12')).toBeVisible()
    expect(rows()).toEqual([
      'GONE | Unknown symbol | — | —',
      'S&P 500 | Current | Dec 30, 2025 | Dec 31, 2025 00:15',
      'DEMO | Current | Dec 30, 2025 | Dec 31, 2025 00:15',
    ])
    expect(queries).toEqual([])
    await userEvent.click(
      screen.getByRole('button', { name: 'Show the requests for DEMO' }),
    )
    expect(await screen.findByText('Requests: 45')).toBeVisible()
    expect(queries).toEqual(['?page=1&pageSize=20&symbol=DEMO.US'])
    expect(rows()).toEqual([
      'Dec 31, 2025 00:15 | DEMO | Prices received | Dec 16, 2025 | 9 | 200 | 1.25',
      'Dec 31, 2025 00:15 | DEMO | Refused | Dec 16, 2025 | 0 | 403 | 1.25',
    ])
    expect(screen.getByText('Refused')).toHaveClass('price-failed')
  })

  it('filters by asset, result and period and starts at the first page again', async () => {
    const queries = start()
    await userEvent.click(await screen.findByRole('tab', { name: 'Requests' }))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Next page' }),
    )
    await waitFor(() => expect(queries.at(-1)).toBe('?page=2&pageSize=20'))
    await userEvent.selectOptions(screen.getByLabelText('Rows per page'), '50')
    await userEvent.selectOptions(
      screen.getByLabelText('Asset'),
      screen.getByRole('option', { name: 'S&P 500' }),
    )
    for (const name of ['Period All time', 'Month', 'November 2025'])
      await userEvent.click(screen.getByRole('button', { name }))
    await userEvent.selectOptions(screen.getByLabelText('Result'), 'Any error')
    expect(
      await screen.findByText('No requests match these filters.'),
    ).toBeVisible()
    expect(queries.at(-1)).toBe(
      '?page=1&pageSize=50&symbol=SP500.IDX&outcome=Failed&from=2025-11-01&to=2025-11-30',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(await screen.findByText('Requests: 45')).toBeVisible()
    expect(queries.at(-1)).toBe('?page=1&pageSize=50')
  })

  it('opens from the notice on the overview', async () => {
    start({ path: '/' })
    await userEvent.click(
      await screen.findByRole('link', {
        name: 'Show all answers of Freedom24',
      }),
    )
    expect(
      await screen.findByRole('heading', { name: 'Freedom24 prices' }),
    ).toBeVisible()
  })

  it('is only for administrators', async () => {
    start({ role: 'User' })
    expect(
      await screen.findByRole('heading', { name: 'Access restricted' }),
    ).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Freedom24 prices' })).toBeNull()
  })
})
