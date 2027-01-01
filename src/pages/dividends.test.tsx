import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import { readDividends } from '../api/dividends'
import { createAppI18n } from '../i18n'
import { testAccount } from '../test/accounts'

const portfolio = {
  id: '019a0000-0000-7000-8000-000000000012',
  name: 'Invented portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id
const money = (receivedUsd: string, withheldUsd: string) => ({
  receivedUsd,
  withheldUsd,
})
const full = {
  knownFrom: null as string | null,
  knownThrough: '2025-07-01' as string | null,
  total: money('1234.5', '2.25'),
  years: [
    { year: 2025, ...money('1214.25', '1.5') },
    { year: 2024, ...money('20.25', '0.75') },
  ],
  assets: [
    { symbol: 'FUND', name: 'Invented fund', ...money('1233.5', '2.25') },
    { symbol: null, name: null, ...money('1', '0') },
  ],
  payments: [
    { date: '2025-06-04', symbol: 'FUND', ...money('0.4', '-0.4') },
    { date: '2025-06-03', symbol: 'FUND', ...money('-8.5', '-1.5') },
    { date: '2025-06-02', symbol: 'FUND', ...money('1222.35', '3.4') },
    { date: '2024-12-31', symbol: 'FUND', ...money('19.25', '0.75') },
    { date: '2024-03-01', symbol: null, ...money('1', '0') },
  ],
}
const none = {
  knownFrom: null,
  knownThrough: null,
  total: money('0', '0'),
  years: [],
  assets: [],
  payments: [],
}

function start(
  data: unknown,
  {
    language = 'en',
    page = base + '/dividends',
    isArchived = false,
  }: { language?: 'en' | 'uk'; page?: string; isArchived?: boolean } = {},
) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/me')) return Response.json(testAccount)
      if (url === '/api' + base)
        return Response.json({ ...portfolio, isArchived })
      if (url === '/api' + base + '/dividends') return Response.json(data)
      return new Response(null, { status: 404 })
    }),
  )
  show(page, language)
}
function show(page: string, language: 'en' | 'uk' = 'en') {
  render(
    <I18nextProvider i18n={createAppI18n(language)}>
      <MemoryRouter initialEntries={[page]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </I18nextProvider>,
  )
}
const rows = (name: string) =>
  within(screen.getByRole('region', { name }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)
const title = 'Import deposits and dividends from Freedom24'

describe('dividends', () => {
  it('shows totals by year and by asset and every payment', async () => {
    start(full, { page: base })
    await userEvent.click(
      await screen.findByRole('link', { name: 'Dividends' }),
    )
    expect(
      await screen.findByRole('heading', { name: 'All dividends' }),
    ).toBeVisible()
    expect(screen.getByText('1,234.50 USD')).toBeVisible()
    expect(screen.getByText('2.25 USD')).toBeVisible()
    expect(rows('By year')).toEqual(['20251,214.251.50', '202420.250.75'])
    expect(rows('By asset')).toEqual([
      'FUNDInvented fund1,233.502.25',
      'No asset1.000.00',
    ])
    expect(rows('Payments: 5')).toEqual([
      'Jun 4, 2025FUND · Tax refund0.40-0.40',
      'Jun 3, 2025FUND · Cancelled dividend-8.50-1.50',
      'Jun 2, 2025FUND1,222.353.40',
      'Dec 31, 2024FUND19.250.75',
      'Mar 1, 20241.000.00',
    ])
    expect(screen.getByText(/known through Jul 1, 2025\./)).toBeVisible()
    expect(screen.getByRole('link', { name: title })).toHaveAttribute(
      'href',
      base + '/cash/import',
    )
    expect(document.title).toBe('Dividends · ZiApp')
  })

  it('shows long lists in pages', async () => {
    const payments = Array.from({ length: 24 }, (_, i) => ({
      date: '2025-01-' + String(24 - i).padStart(2, '0'),
      symbol: 'FUND',
      ...money('1', '0'),
    }))
    start({ ...full, payments })
    await screen.findByRole('heading', { name: 'Payments: 24' })
    expect(rows('Payments: 24')).toHaveLength(20)
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(rows('Payments: 24')).toHaveLength(4)
    expect(rows('Payments: 24').at(-1)).toMatch(/^Jan 1, 2025/)
  })

  it('leads to the import while there are no dividends', async () => {
    start(none)
    expect(await screen.findByText(/There are no dividends yet/)).toBeVisible()
    expect(screen.getByRole('link', { name: title })).toBeVisible()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('says which dividends may be missing', async () => {
    start({ ...full, knownFrom: '2024-01-15', knownThrough: null })
    expect(
      await screen.findByText(/Some dividends may be missing/),
    ).toBeVisible()
    expect(
      screen.getByText(/starts on Jan 15, 2024\. Earlier dividends/),
    ).toBeVisible()
  })

  it('offers no import in an archived portfolio', async () => {
    start(full, { isArchived: true })
    await screen.findByRole('heading', { name: 'All dividends' })
    expect(screen.queryByRole('link', { name: title })).toBeNull()
  })

  it('uses the number and date format of the language', async () => {
    start(full, { language: 'uk' })
    await screen.findByRole('heading', { name: 'Усі дивіденди' })
    expect(rows('За роками')[0]).toMatch(/^20251\s214,251,50$/)
    expect(screen.getByText(/відомі до 1 лип\. 2025\. /)).toBeVisible()
  })

  it.each([
    ['/dividends', 'Dividends'],
    ['/balances', 'Compare with the S&P 500'],
    ['/balances/import', 'Import old records from Excel'],
    ['/cash/import', title],
  ])('returns to %s after signing in', async (page, heading) => {
    let signedIn = false
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
        if (url.endsWith('/login')) signedIn = true
        if (!signedIn) return new Response(null, { status: 401 })
        if (url === '/api' + base) return Response.json(portfolio)
        return url.includes('/auth/')
          ? Response.json(testAccount)
          : new Response(null, { status: 404 })
      }),
    )
    show(base + page)
    await userEvent.type(
      await screen.findByLabelText('Email address'),
      testAccount.email,
    )
    await userEvent.type(screen.getByLabelText('Password'), 'Any!Password123')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: heading }),
    ).toBeVisible()
  })

  it('accepts only complete responses', () => {
    expect(readDividends(full).assets[1]!.symbol).toBeNull()
    expect(() => readDividends({ ...full, total: null })).toThrow()
    expect(() => readDividends({ ...full, knownThrough: '1 Jul' })).toThrow()
    expect(() =>
      readDividends({ ...full, years: [{ year: '2025', ...money('1', '0') }] }),
    ).toThrow()
  })
})
