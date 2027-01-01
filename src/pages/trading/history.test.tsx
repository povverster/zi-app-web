import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { App } from '../../app/app'
import { AuthProvider } from '../../auth/provider'
import { createAppI18n } from '../../i18n'
import { testAccount } from '../../test/accounts'
import { readTradeHistory } from '../../api/trade-history'

// Invented trades.
const id = (n: number) => '019a0000-0000-7000-8000-0000000000' + n
const portfolio = {
  id: id(11),
  name: 'Invented portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id + '/trades'
const buy = {
  id: id(21),
  portfolioId: portfolio.id,
  fifoOrderId: id(21),
  instrumentId: id(31),
  side: 'Buy',
  // Already the next year in UTC.
  executedAtOriginal: '2024-12-31T23:30:00-05:00' as string | null,
  executedAtUtc: '2025-01-01T04:30:00Z',
  quantity: '1250.5',
  unitPriceUsd: '20.125',
  feeUsd: '1.2',
  brokerTransactionId: null,
  isSuperseded: false,
  rateStatus: 'Resolved',
  symbol: 'FUND',
  amountUsd: '25166.31' as string | null,
  rateToUah: '42.0385' as string | null,
}
const sell = {
  ...buy,
  id: id(22),
  instrumentId: id(32),
  side: 'Sell',
  executedAtOriginal: null,
  executedAtUtc: '2025-06-02T10:15:00Z',
  quantity: '2',
  unitPriceUsd: '30',
  feeUsd: '0',
  isSuperseded: true,
  rateStatus: 'Pending',
  symbol: 'STCK',
  amountUsd: null,
  rateToUah: null,
}
const history = {
  items: [sell, buy],
  page: 1,
  pageSize: 20,
  totalCount: 45,
  years: [2025, 2024],
  assets: [
    { id: id(31), symbol: 'FUND' },
    { id: id(32), symbol: 'STCK' },
  ],
}
const none = { ...history, items: [], totalCount: 0 }

function start(
  reply: (query: URLSearchParams) => unknown = () => history,
  language: 'en' | 'uk' = 'en',
) {
  const queries: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/me')) return Response.json(testAccount)
      if (url === '/api/portfolios/' + portfolio.id)
        return Response.json(portfolio)
      if (url.endsWith('/exchange-rates/pending'))
        return Response.json({ pending: 0 })
      if (url === '/api' + base + '/' + buy.id) return Response.json(buy)
      if (url.startsWith('/api' + base + '?')) {
        const query = url.split('?')[1]!
        queries.push(query)
        return Response.json(reply(new URLSearchParams(query)))
      }
      return new Response(null, { status: 404 })
    }),
  )
  render(
    <I18nextProvider i18n={createAppI18n(language)}>
      <MemoryRouter initialEntries={[base]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </I18nextProvider>,
  )
  return queries
}
const rows = () =>
  [...document.querySelectorAll('tbody tr')].map((row) =>
    [...row.children].map((cell) => cell.textContent).join(' | '),
  )
const sent = (queries: string[], query: string) =>
  waitFor(() => expect(queries.at(-1)).toBe(query))
const plain = '&includeSuperseded=false'
const scroll = vi.fn()
Element.prototype.scrollIntoView = scroll

afterEach(() => {
  scroll.mockReset()
  vi.unstubAllGlobals()
})

describe('trade history', () => {
  it('shows one line per trade, the newest first', async () => {
    const queries = start()
    expect(await screen.findByText('Trades: 45')).toBeVisible()
    expect(queries).toEqual([
      'page=1&pageSize=20&sort=Date&descending=true' + plain,
    ])
    expect(rows()).toEqual([
      'Jun 2, 2025 10:15Replaced or deleted | STCK | Sell | 2 | 30.00 | — | 0.00 | Rate pending',
      'Dec 31, 2024 23:30 | FUND | Buy | 1,250.5 | 20.125 | 25,166.31 | 1.20 | 42.0385',
    ])
    expect(screen.getByRole('columnheader', { name: 'Date' })).toHaveAttribute(
      'aria-sort',
      'descending',
    )
    expect(screen.getByRole('link', { name: 'Dec 31, 2024' })).toHaveAttribute(
      'href',
      base + '/' + buy.id,
    )
  })

  it('sorts by a column and turns the order around', async () => {
    const queries = start()
    const sort = async (name: string) =>
      userEvent.click(await screen.findByRole('button', { name }))
    await sort('Date')
    await sent(queries, 'page=1&pageSize=20&sort=Date&descending=false' + plain)
    await sort('Amount, USD')
    await sent(
      queries,
      'page=1&pageSize=20&sort=Amount&descending=true' + plain,
    )
    await sort('Asset')
    await sent(
      queries,
      'page=1&pageSize=20&sort=Symbol&descending=false' + plain,
    )
    expect(screen.getByRole('columnheader', { name: 'Asset' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    )
    expect(
      screen.getByRole('columnheader', { name: 'Date' }),
    ).not.toHaveAttribute('aria-sort')
  })

  it('filters, changes the page size and starts at the first page again', async () => {
    const queries = start((query) => (query.get('year') ? none : history))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Next page' }),
    )
    await sent(queries, 'page=2&pageSize=20&sort=Date&descending=true' + plain)
    expect(scroll).toHaveBeenCalledTimes(1)
    await userEvent.selectOptions(
      screen.getByLabelText('Trades per page'),
      '50',
    )
    await sent(queries, 'page=1&pageSize=50&sort=Date&descending=true' + plain)
    // 45 trades fit on one page now.
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull(),
    )
    const view = 'page=1&pageSize=50&sort=Date&descending=true'
    await userEvent.selectOptions(screen.getByLabelText('Asset'), 'FUND')
    await sent(queries, view + '&instrumentId=' + id(31) + plain)
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'Sell')
    await sent(queries, view + '&instrumentId=' + id(31) + '&side=Sell' + plain)
    await userEvent.selectOptions(screen.getByLabelText('Year'), '2024')
    expect(
      await screen.findByText('No trades match these filters.'),
    ).toBeVisible()
    expect(screen.getByLabelText('Year')).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    await sent(queries, view + plain)
    expect(await screen.findByText('Trades: 45')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull()
    await userEvent.click(
      screen.getByLabelText('Include replaced and deleted trades'),
    )
    await sent(queries, view + '&includeSuperseded=true')
  })

  it('keeps the filters after a trade was opened', async () => {
    const queries = start()
    await userEvent.selectOptions(await screen.findByLabelText('Type'), 'Buy')
    await userEvent.click(screen.getByRole('link', { name: 'Dec 31, 2024' }))
    await screen.findByRole('heading', { name: 'Trade details' })
    await userEvent.click(
      screen.getAllByRole('link', { name: 'All trades' })[0]!,
    )
    expect(await screen.findByLabelText('Type')).toHaveValue('Buy')
    expect(queries.at(-1)).toContain('side=Buy')
  })

  it('says when there are no trades at all', async () => {
    start(() => ({ ...none, years: [], assets: [] }))
    expect(await screen.findByText('There are no trades yet.')).toBeVisible()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('uses the number and date format of the language', async () => {
    start(undefined, 'uk')
    expect(await screen.findByText('Угоди: 45')).toBeVisible()
    expect(rows()[1]).toMatch(
      /^31 груд\. 2024 23:30 \| FUND \| Купівля \| 1\s250,5 \| 20,125 \| 25\s166,31 \| 1,20 \| 42,0385$/,
    )
  })

  it('refuses malformed responses', () => {
    expect(readTradeHistory(history).items).toHaveLength(2)
    for (const change of [
      { items: null },
      { totalCount: -1 },
      { years: ['2025'] },
      { assets: [{ id: 'x', symbol: 'FUND' }] },
      { items: [{ ...buy, symbol: null }] },
      { items: [{ ...buy, amountUsd: 1 }] },
      { items: [{ ...buy, rateToUah: '0' }] },
      { items: [{ ...buy, side: 'Hold' }] },
    ])
      expect(() => readTradeHistory({ ...history, ...change })).toThrow()
    expect(() => readTradeHistory(null)).toThrow()
  })
})
