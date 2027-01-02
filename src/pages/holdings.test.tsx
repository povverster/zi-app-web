import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import { createAppI18n } from '../i18n'
import { testAccount } from '../test/accounts'

// Invented holdings.
const id = (n: number) => '019a0000-0000-7000-8000-0000000000' + n
const portfolio = {
  id: id(11),
  name: 'Invented portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const totals = {
  grossDifferenceUsd: '-1234567.895',
  grossDifferenceUah: '0.005',
  expensesUsd: '12.3400000000000000000000000004',
  expensesUah: '9007199254740993.125',
  profitUsd: '-0.0049999999999999999999999999',
  profitUah: '0',
}
const position = (n: number, symbol: string, quantity: string) => ({
  instrument: {
    id: id(n),
    symbol,
    name: symbol + ' fund',
    type: 'Etf',
    isin: null,
    currencyCode: 'USD',
  },
  quantity,
  status: 'Complete',
  splits: [] as unknown[],
  trades: [] as unknown[],
  rateBlockers: [] as unknown[],
  realizedTotals: totals,
  openLots: [] as unknown[],
  realizedMatches: [] as unknown[],
})
const held = position(21, 'HELD', '1234.3333333333333333333333333')
const tiny = position(22, 'TINY', '0.0000000000000000000000000001')
const sold = position(23, 'SOLD', '0')

function start(
  positions: unknown[] = [sold, held, tiny],
  search = '',
  language: 'en' | 'uk' = 'en',
) {
  const paths: string[] = []
  const complete = !JSON.stringify(positions).includes('PendingRates')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/me')) return Response.json(testAccount)
      if (url === '/api/portfolios/' + portfolio.id)
        return Response.json(portfolio)
      if (url.endsWith('/exchange-rates/pending'))
        return Response.json({ pending: 0 })
      if (url.includes('/holdings')) {
        paths.push(url.split('/holdings')[1]!)
        return Response.json({
          portfolioId: portfolio.id,
          asOfUtc: '2026-01-01T09:05:07.1234567+00:00',
          calculationVersion: 'fifo-uah-v2-remaining-cost',
          isComplete: complete,
          isTaxReady: false,
          positions,
          realizedTotals: complete ? totals : null,
        })
      }
      return new Response(null, { status: 404 })
    }),
  )
  render(
    <I18nextProvider i18n={createAppI18n(language)}>
      <MemoryRouter
        initialEntries={['/portfolios/' + portfolio.id + '/holdings' + search]}
      >
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </I18nextProvider>,
  )
  return paths
}
/** The closed lines: symbol, name, quantity and the result in both currencies. */
const assets = () =>
  [...document.querySelectorAll('.positions summary')].map((line) =>
    [...line.querySelectorAll(':scope > :not(svg)')]
      .map((cell) => cell.textContent)
      .join(' | '),
  )
const openTab = async (name: string) =>
  userEvent.click(await screen.findByRole('tab', { name }))
const openAssets = () =>
  Promise.all(
    [...document.querySelectorAll('.positions summary')].map((line) =>
      userEvent.click(line),
    ),
  )
const table = (caption: string) =>
  [
    ...screen.getByText(caption).closest('table')!.querySelectorAll('tbody tr'),
  ].map((row) => [...row.children].map((cell) => cell.textContent).join(' | '))
const amounts = async () =>
  within((await screen.findAllByRole('table'))[0]!)
    .getAllByRole('cell')
    .map((cell) => cell.textContent)

afterEach(() => vi.unstubAllGlobals())

describe('holdings', () => {
  it('opens with the assets you hold and keeps sold ones in a tab', async () => {
    const paths = start()
    await openTab('You hold: 2')
    // A tiny quantity is not zero. Without sales there is no result.
    expect(assets()).toEqual([
      'HELD | HELD fund | Quantity 1,234.33333333 | Net result, USD — | Net result, UAH —',
      `TINY | TINY fund | Quantity ${tiny.quantity} | Net result, USD — | Net result, UAH —`,
    ])
    await openTab('Sold: 1')
    expect(assets()).toEqual([
      'SOLD | SOLD fund | Quantity 0 | Net result, USD — | Net result, UAH —',
    ])
    expect(paths).toEqual([''])
  })

  it('keeps the tab with another date', async () => {
    const paths = start(undefined, '?tab=sold')
    const sold = () =>
      screen.findByRole('tab', { name: 'Sold: 1', selected: true })
    expect(await sold()).toBeVisible()
    await userEvent.type(screen.getByLabelText('Date (optional)'), '2025-12-31')
    await userEvent.click(screen.getByRole('button', { name: 'Show holdings' }))
    expect(await sold()).toBeVisible()
    expect(paths.at(-1)).toBe('?asOf=2025-12-31T23%3A59%3A59.999999Z')
    expect(screen.getByText('As of Jan 1, 2026 09:05 (UTC)')).toBeVisible()
    // Today is the current view, because the API refuses a later moment.
    await userEvent.clear(screen.getByLabelText('Date (optional)'))
    await userEvent.type(
      screen.getByLabelText('Date (optional)'),
      new Date().toISOString().slice(0, 10),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Show holdings' }))
    expect(await sold()).toBeVisible()
    expect(paths.at(-1)).toBe('')
  })

  it('has a tab for sold assets only when something is sold', async () => {
    start([held])
    await openTab('You hold: 1')
    expect(screen.getAllByRole('tab').map((item) => item.textContent)).toEqual([
      'You hold: 1',
      'Realized results',
    ])
  })

  it('says when everything is sold', async () => {
    start([sold])
    expect(
      await screen.findByText(
        'You have no open positions. All assets are sold.',
      ),
    ).toBeVisible()
    await openTab('Sold: 1')
    expect(screen.queryByText(/All assets are sold/)).toBeNull()
    expect(assets()).toHaveLength(1)
  })

  it('says when there are no trades', async () => {
    start([])
    expect(
      await screen.findByText('There are no trades up to this date.'),
    ).toBeVisible()
    expect(screen.queryByRole('tab')).toBeNull()
  })

  it('rounds amounts to two decimals and shows exact ones on request', async () => {
    start()
    await openTab('Realized results')
    expect(await amounts()).toEqual([
      '-1,234,567.90',
      '0.01',
      '12.34',
      // More digits than a JavaScript number can hold.
      '9,007,199,254,740,993.13',
      // No minus before a zero.
      '0.00',
      '0.00',
    ])
    await userEvent.click(
      screen.getByLabelText('Show exact amounts without rounding'),
    )
    expect(await amounts()).toEqual(Object.values(totals))
    await openTab('You hold: 2')
    expect(assets()[0]).toContain('Quantity ' + held.quantity)
  })

  it('names trades by their date and rate instead of an ID', async () => {
    const trade = (n: number, side: string, rateToUah: string | null) => ({
      id: id(n),
      side,
      // Already the next year in UTC.
      executedAtUtc: '2025-01-01T04:30:00Z',
      executedAtOriginal: side === 'Buy' ? '2024-12-31T23:30:00-05:00' : null,
      rateToUah,
    })
    const money = Object.fromEntries(
      ['purchaseCost', 'purchaseFee', 'saleProceeds', 'saleFee', 'profit']
        .flatMap((name) => [name + 'Usd', name + 'Uah'])
        .map((name, i) => [name, String(i + 1)]),
    )
    const lot = {
      purchaseTradeId: id(41),
      exchangeRateId: id(51),
      quantity: '2',
    }
    start([
      {
        ...held,
        splits: [
          {
            id: id(61),
            effectiveAtUtc: '2024-10-11T04:00:00Z',
            effectiveAtOriginal: null,
            numerator: '3',
            denominator: '1',
          },
        ],
        trades: [
          trade(41, 'Buy', '42.0385'),
          trade(42, 'Sell', '41.5'),
          trade(44, 'Sell', '41.5'),
        ],
        openLots: [{ ...lot, ...money }],
        realizedMatches: [
          {
            ...lot,
            ...money,
            saleTradeId: id(42),
            purchaseRateId: id(51),
            saleRateId: id(52),
          },
          {
            ...lot,
            ...money,
            quantity: '0.5',
            saleTradeId: id(44),
            purchaseRateId: id(51),
            saleRateId: id(52),
          },
        ],
      },
      {
        ...position(24, 'WAIT', '1'),
        status: 'PendingRates',
        trades: [trade(43, 'Buy', null)],
        rateBlockers: [{ tradeId: id(43), status: 'Pending' }],
        realizedTotals: null,
        openLots: null,
        realizedMatches: null,
      },
    ])
    await openTab('You hold: 2')
    expect(assets()).toEqual([
      'HELD | HELD fund | Quantity 1,234.33333333 | Net result, USD 0.00 | Net result, UAH 0.00',
      'WAIT | WAIT fund | Quantity 1 | Waiting for exchange rates',
    ])
    await openAssets()
    const text = screen.getByRole('main').textContent
    expect(text).toContain('Splits (1)Oct 11, 2024 04:00 · 3 : 1')
    expect(table('Open FIFO lots')).toEqual([
      'Dec 31, 2024 23:30 | 2 | 42.0385 | 1.00 | 2.00 | 3.00 | 4.00',
    ])
    // The newest sale comes first, with a line for each currency.
    expect(table('Realized FIFO matches')).toEqual([
      'Jan 1, 2025 04:30NBU rate 41.5000 | Dec 31, 2024 23:30NBU rate 42.0385 | 0.5 | USD | 1.00 | 5.00 | 3.00 | 7.00 | 9.00',
      'UAH | 2.00 | 6.00 | 4.00 | 8.00 | 10.00',
      'Jan 1, 2025 04:30NBU rate 41.5000 | Dec 31, 2024 23:30NBU rate 42.0385 | 2 | USD | 1.00 | 5.00 | 3.00 | 7.00 | 9.00',
      'UAH | 2.00 | 6.00 | 4.00 | 8.00 | 10.00',
    ])
    expect(text).toContain('Dec 31, 2024 23:30 · Buy · Rate pending')
    expect(text).not.toMatch(/019a0000|fifo-uah/)
    expect(
      screen
        .getAllByRole('link', { name: 'Jan 1, 2025 04:30', hidden: true })
        .map((link) => link.getAttribute('href')),
    ).toEqual([44, 42].map((n) => '/portfolios/' + id(11) + '/trades/' + id(n)))
  })

  it('refuses a position that refers to an unknown trade', async () => {
    start([
      {
        ...held,
        status: 'PendingRates',
        rateBlockers: [{ tradeId: id(43), status: 'Pending' }],
        realizedTotals: null,
        openLots: null,
        realizedMatches: null,
      },
    ])
    expect(await screen.findByRole('alert')).toBeVisible()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('uses the number format of the language', async () => {
    start(undefined, '', 'uk')
    await openTab('Реалізовані результати')
    expect((await amounts())[0]).toMatch(/^-1\s234\s567,90$/)
    await userEvent.click(
      screen.getByLabelText('Показати точні суми без округлення'),
    )
    expect((await amounts())[0]).toBe('-1234567,895')
  })
})
