import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
const money = (
  receivedUsd: string,
  withheldUsd: string,
  beforeTaxUsd: string,
  beforeTaxUah: string | null,
) => ({ receivedUsd, withheldUsd, beforeTaxUsd, beforeTaxUah })
const full = {
  knownFrom: null as string | null,
  knownThrough: '2025-07-01' as string | null,
  total: money('1234.5', '2.25', '1236.75', '52561.925'),
  years: [
    { year: 2025, ...money('1214.25', '1.5', '1215.75', '51669.425') },
    { year: 2024, ...money('20.25', '0.75', '21', '892.5') },
  ],
  assets: [
    {
      symbol: 'FUND',
      name: 'Invented fund',
      ...money('1233.5', '2.25', '1235.75', '52519.425'),
    },
    { symbol: null, name: null, ...money('1', '0', '1', '42.5') },
  ],
  payments: [
    {
      date: '2025-06-04',
      symbol: 'FUND',
      rateToUah: null,
      ...money('0.4', '-0.4', '0', '0'),
    },
    {
      date: '2025-06-03',
      symbol: 'FUND',
      rateToUah: '42.5',
      ...money('-8.5', '-1.5', '-10', '-425'),
    },
    {
      date: '2025-06-02',
      symbol: 'FUND',
      rateToUah: '42.5001',
      ...money('1222.35', '3.4', '1225.75', '52094.497575'),
    },
    {
      date: '2024-12-31',
      symbol: 'FUND',
      rateToUah: '42.5',
      ...money('19.25', '0.75', '20', '850'),
    },
    {
      date: '2024-03-01',
      symbol: null,
      rateToUah: '42.5',
      ...money('1', '0', '1', '42.5'),
    },
  ],
}
const of2025 = {
  ...full,
  total: full.years[0]!,
  payments: full.payments.slice(0, 3),
}
const of2024 = {
  ...full,
  total: full.years[1]!,
  assets: [
    {
      symbol: 'FUND',
      name: 'Invented fund',
      ...money('19.25', '0.75', '20', '850'),
    },
  ],
  payments: full.payments.slice(3),
}
const none = {
  knownFrom: null,
  knownThrough: null,
  total: money('0', '0', '0', '0'),
  years: [],
  assets: [],
  payments: [],
}

function start(
  data: unknown,
  {
    language = 'en',
    page = base + '/dividends?year=all',
    isArchived = false,
    pending = 0,
    years = {},
  }: {
    language?: 'en' | 'uk'
    page?: string
    isArchived?: boolean
    pending?: number
    years?: Record<string, unknown>
  } = {},
) {
  const api = '/api' + base + '/dividends'
  let rates = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/me')) return Response.json(testAccount)
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (url === api + '/exchange-rates/pending')
        return Response.json({ pending })
      if (url === api + '/exchange-rates/resolve-pending') {
        rates = true
        return Response.json({
          resolved: pending,
          pending: 0,
          nextAfter: null,
          missingDates: [],
        })
      }
      if (url.startsWith(api + '?year='))
        return Response.json(
          years[url.slice(-4)] ?? { ...none, years: full.years },
        )
      if (url === '/api' + base)
        return Response.json({ ...portfolio, isArchived })
      if (url === api) return Response.json(rates ? full : data)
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
    .map((row) => [...row.children].map((cell) => cell.textContent).join(' | '))
const openTab = async (name: string) =>
  userEvent.click(await screen.findByRole('tab', { name }))
const metrics = () =>
  [...document.querySelectorAll('.perf-metrics div')].map(
    (item) => item.textContent,
  )
const title = 'Import deposits and dividends from Freedom24'

describe('dividends', () => {
  const today = (now: string) =>
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(now) })
  beforeEach(() => {
    today('2025-07-02T12:00:00Z')
    return () => vi.useRealTimers()
  })

  it('opens with the current year', async () => {
    start(full, { page: base, years: { 2025: of2025, 2024: of2024 } })
    await userEvent.click(
      await screen.findByRole('link', { name: 'Dividends' }),
    )
    expect(
      await screen.findByRole('heading', { name: 'Dividends in 2025' }),
    ).toBeVisible()
    expect(screen.getByLabelText('Year')).toHaveValue('2025')
    expect(screen.getByRole('tab', { name: 'Payments: 3' })).toBeVisible()
    expect(screen.queryByRole('tab', { name: 'By year' })).toBeNull()
  })

  it.each(['', '?year=2023', '?year=x'])(
    'opens with the newest year that has dividends for "%s"',
    async (query) => {
      today('2026-01-01T12:00:00Z')
      start(full, {
        page: base + '/dividends' + query,
        years: { 2025: of2025, 2024: of2024 },
      })
      expect(
        await screen.findByRole('heading', { name: 'Dividends in 2025' }),
      ).toBeVisible()
      expect(screen.getByLabelText('Year')).toHaveValue('2025')
    },
  )

  it('shows totals by year and by asset and every payment', async () => {
    start(full)
    expect(
      await screen.findByRole('heading', { name: 'All dividends' }),
    ).toBeVisible()
    expect(metrics()).toEqual([
      'Before tax1,236.75 USD',
      'Before tax in hryvnia52,561.93 UAH',
      'Withheld tax2.25 USD',
      'Received1,234.50 USD',
    ])
    expect(rows('By year')).toEqual([
      '2025 | 1,215.75 | 51,669.43 | 1.50 | 1,214.25',
      '2024 | 21.00 | 892.50 | 0.75 | 20.25',
    ])
    await openTab('By asset')
    expect(rows('By asset')).toEqual([
      'FUNDInvented fund | 1,235.75 | 52,519.43 | 2.25 | 1,233.50',
      'No asset | 1.00 | 42.50 | 0.00 | 1.00',
    ])
    await openTab('Payments: 5')
    expect(rows('Payments: 5')).toEqual([
      'Jun 4, 2025FUND · Tax refund | 0.00 | — | 0.00 | -0.40 | 0.40',
      'Jun 3, 2025FUND · Cancelled dividend | -10.00 | 42.5000 | -425.00 | -1.50 | -8.50',
      'Jun 2, 2025FUND | 1,225.75 | 42.5001 | 52,094.50 | 3.40 | 1,222.35',
      'Dec 31, 2024FUND | 20.00 | 42.5000 | 850.00 | 0.75 | 19.25',
      'Mar 1, 2024 | 1.00 | 42.5000 | 42.50 | 0.00 | 1.00',
    ])
    expect(screen.queryByRole('button', { name: /Get NBU rates/ })).toBeNull()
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
      rateToUah: '42',
      ...money('1', '0', '1', '42'),
    }))
    start({ ...full, payments })
    await openTab('Payments: 24')
    expect(rows('Payments: 24')).toHaveLength(20)
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(rows('Payments: 24')).toHaveLength(4)
    expect(rows('Payments: 24').at(-1)).toMatch(/^Jan 1, 2025/)
  })

  it('shows one year and keeps the choice in the address', async () => {
    start(full, { years: { 2024: of2024 } })
    const year = await screen.findByLabelText('Year')
    expect(
      within(year)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['All years', '2025', '2024'])
    await userEvent.selectOptions(year, '2024')
    expect(
      await screen.findByRole('tab', { name: 'Payments: 2' }),
    ).toBeVisible()
    expect(
      screen.getByRole('heading', { name: 'Dividends in 2024' }),
    ).toBeVisible()
    expect(metrics()[1]).toBe('Before tax in hryvnia892.50 UAH')
    expect(rows('By asset')).toHaveLength(1)
    expect(screen.queryByRole('tab', { name: 'By year' })).toBeNull()
    expect(screen.getByLabelText('Year')).toHaveFocus()
    await userEvent.selectOptions(screen.getByLabelText('Year'), '')
    expect(
      await screen.findByRole('tab', { name: 'Payments: 5' }),
    ).toBeVisible()
    expect(screen.getByRole('region', { name: 'By year' })).toBeVisible()
    // Another year opens on the chosen tab.
    await openTab('Payments: 5')
    await userEvent.selectOptions(screen.getByLabelText('Year'), '2024')
    await screen.findByRole('tab', { name: 'Payments: 2' })
    expect(rows('Payments: 2')).toHaveLength(2)
  })

  it('gets the missing NBU rates and then shows hryvnia', async () => {
    const unknown = { beforeTaxUah: null }
    start(
      {
        ...full,
        total: { ...full.total, ...unknown },
        years: full.years.map((row) => ({ ...row, ...unknown })),
        assets: full.assets.map((row) => ({ ...row, ...unknown })),
        payments: full.payments.map((row) => ({
          ...row,
          ...unknown,
          rateToUah: null,
        })),
      },
      { pending: 4 },
    )
    expect(
      await screen.findByText(/^Dividends without an NBU rate: 4\./),
    ).toBeVisible()
    await screen.findByRole('heading', { name: 'All dividends' })
    expect(metrics()[1]).toBe('Before tax in hryvnia—')
    expect(rows('By year')[1]).toBe('2024 | 21.00 | — | 0.75 | 20.25')
    await userEvent.click(
      screen.getByRole('button', { name: 'Get NBU rates for all dividends' }),
    )
    expect(await screen.findByText('52,561.93 UAH')).toBeVisible()
    expect(screen.getByText('Rates added: 4.')).toBeVisible()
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
    expect(rows('За роками')[0]).toMatch(
      /^2025 \| 1\s215,75 \| 51\s669,43 \| 1,50 \| 1\s214,25$/,
    )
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
    expect(() =>
      readDividends({ ...full, total: { ...full.total, beforeTaxUah: 1 } }),
    ).toThrow()
    expect(() => readDividends({ ...full, knownThrough: '1 Jul' })).toThrow()
    expect(() =>
      readDividends({ ...full, years: [{ ...full.years[0], year: '2025' }] }),
    ).toThrow()
  })
})
