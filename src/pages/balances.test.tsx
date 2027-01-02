import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import { readBalances, validBalance, validLevel } from '../api/balances'
import { createAppI18n } from '../i18n'
import { testAccount } from '../test/accounts'
import { noValue } from '../test/value'

const portfolio = {
  id: '019a0000-0000-7000-8000-000000000011',
  name: 'Invented portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id
const path = '/api' + base + '/balances'
const first = {
  date: '2025-01-01',
  balanceUsd: '1000',
  indexLevel: '5000',
  depositsUsd: '0',
  indexBalanceUsd: '1000',
  differenceUsd: '0',
}
const second = {
  date: '2025-02-01',
  balanceUsd: '1600.5',
  indexLevel: '5500',
  depositsUsd: '550',
  indexBalanceUsd: '1650',
  differenceUsd: '-49.5',
}
const two = {
  depositsKnownFrom: null as string | null,
  depositsKnownThrough: '2025-02-01' as string | null,
  records: [first, second],
  periods: [
    { from: '2025-01-01', to: '2025-12-31' },
    { from: '2025-01-01', to: '2025-01-31' },
  ],
  summary: {
    from: '2025-01-01',
    to: '2025-02-01',
    startUsd: '1000',
    depositsUsd: '550',
    contributedUsd: '1550',
    balanceUsd: '1600.5',
    gainUsd: '50.5',
    gainPercent: '3.26' as string | null,
    indexBalanceUsd: '1650',
    indexGainUsd: '100',
    indexGainPercent: '6.45' as string | null,
    differenceUsd: '-49.5',
    indexChangePercent: '10',
  } as object | null,
}
const one = { ...two, records: [first], periods: [], summary: null }
const none = { ...one, records: [], depositsKnownThrough: null }
const problem = (status: number, code?: string) =>
  Response.json({ status, code }, { status })

function start(
  read: unknown,
  write: () => Response = () => Response.json(two),
  {
    language = 'en',
    data = portfolio,
    page = base,
  }: {
    language?: 'en' | 'uk'
    data?: typeof portfolio
    page?: string
  } = {},
) {
  const writes: unknown[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/me')) return Response.json(testAccount)
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (url === '/api' + base) return Response.json(data)
      if (url.startsWith('/api' + base + '/value'))
        return Response.json(noValue)
      if (!url.startsWith(path)) return new Response(null, { status: 404 })
      if (!init?.method)
        return Response.json(typeof read === 'function' ? read(url) : read)
      writes.push([
        init.method,
        url.slice(path.length),
        init.body && JSON.parse(String(init.body)),
      ])
      const answer = write()
      if (answer.ok) read = await answer.clone().json()
      return answer
    }),
  )
  render(
    <I18nextProvider i18n={createAppI18n(language)}>
      <MemoryRouter initialEntries={[page]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </I18nextProvider>,
  )
  return writes
}
async function enter(balance: string, level: string, date?: string) {
  if (date) {
    const field = await screen.findByLabelText('Date')
    await userEvent.clear(field)
    await userEvent.type(field, date)
  }
  for (const [label, value] of [
    ['Account balance (USD)', balance],
    ['S&P 500 level', level],
  ] as const) {
    const field = await screen.findByLabelText(label)
    await userEvent.clear(field)
    await userEvent.type(field, value)
  }
}
const records = { page: base + '/balances' }
const openTab = async (name: string) =>
  userEvent.click(await screen.findByRole('tab', { name }))
const save = () =>
  userEvent.click(screen.getByRole('button', { name: 'Save record' }))

describe('balance records', () => {
  it('compares the portfolio with the same money in the index', async () => {
    start(two, undefined, records)
    expect(
      await screen.findByRole('tab', { name: 'Your result' }),
    ).toBeVisible()
    expect(screen.getByText('Jan 1, 2025 – Feb 1, 2025')).toBeVisible()
    const details = within(
      screen.getByRole('table', { name: 'How the result is calculated' }),
    )
    expect(details.getAllByRole('row').map((row) => row.textContent)).toEqual([
      'USDYour portfolioS&P 500',
      'Starting balance1,000.001,000.00',
      'Deposits less withdrawals550.00550.00',
      'Total paid in1,550.001,550.00',
      'Balance1,600.501,650.00',
      'Gain+50.50+100.00',
      'Gain as a share of the total paid in3.26%6.45%',
    ])
    expect(screen.getByText('-49.50 USD')).toBeVisible()
    expect(screen.getByText(/The index itself changed by 10%\./)).toBeVisible()
    // The newest record comes first.
    await openTab('Records: 2')
    const list = within(screen.getByRole('region', { name: 'Records: 2' }))
    expect(list.getAllByRole('button').map((item) => item.textContent)).toEqual(
      ['Feb 1, 2025', 'Jan 1, 2025'],
    )
    expect(screen.queryByText(/Deposits are known through/)).toBeNull()
    expect(screen.queryByText(/does not know your deposits/)).toBeNull()
  })
  it('adds a record and keeps the next form empty', async () => {
    const writes = start(none)
    expect(await screen.findByLabelText('Date')).toHaveValue(
      new Intl.DateTimeFormat('sv-SE').format(new Date()),
    )
    expect(
      screen.getByText(/^Enter what your broker shows today\./),
    ).toBeVisible()
    expect(screen.queryByText('Your result')).toBeNull()
    await enter('1 600.50', '5 500.00', '2025-02-01')
    await save()
    expect(await screen.findByText('Record saved.')).toBeVisible()
    expect(writes).toEqual([
      [
        'POST',
        '',
        { date: '2025-02-01', balanceUsd: '1600.50', indexLevel: '5500.00' },
      ],
    ])
    expect(screen.getByLabelText('Account balance (USD)')).toHaveValue('')
    expect(screen.getByText('1,600.50 USD')).toBeVisible()
    expect(
      screen.getByText('Last record: Feb 1, 2025, 1,600.50 USD.'),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'All records and details' }),
    ).toHaveAttribute('href', base + '/balances')
  })
  it('asks for a second record after the first one', async () => {
    start(one)
    expect(await screen.findByText(/^Add one more record later/)).toBeVisible()
  })
  it('shows the result of a chosen period and keeps it in the links', async () => {
    const asked: string[] = []
    start((url: string) => {
      asked.push(url.slice(path.length))
      return url.includes('2025-01-31')
        ? { ...two, summary: { ...two.summary, balanceUsd: '1234' } }
        : url.includes('?')
          ? { ...two, summary: null }
          : two
    })
    const choose = async (...names: string[]) => {
      for (const name of names)
        await userEvent.click(await screen.findByRole('button', { name }))
    }
    await choose('Period All time')
    // There is no quarter with a result, and the last days never have one.
    expect(
      within(screen.getByRole('group', { name: 'Period' }))
        .getAllByRole('button')
        .map((item) => item.textContent),
    ).toEqual(['All time', 'Month', 'Year', 'Own dates'])
    await choose('Month', 'January 2025')
    expect(await screen.findByText('1,234.00 USD')).toBeVisible()
    expect(screen.getByText('Jan 1, 2025 – Feb 1, 2025')).toBeVisible()
    const period = '?from=2025-01-01&to=2025-01-31'
    await userEvent.click(
      screen.getByRole('link', { name: 'All records and details' }),
    )
    expect(
      await screen.findByRole('button', { name: 'Period January 2025' }),
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Invented portfolio' }),
    ).toHaveAttribute('href', base + period)
    await choose('Period January 2025', 'Year', '2025')
    expect(
      await screen.findByText(/^There is no result for these dates\./),
    ).toBeVisible()
    expect(screen.queryByText('1,234.00 USD')).toBeNull()
    await choose('Period 2025', 'All time')
    expect(await screen.findByText('1,600.50 USD')).toBeVisible()
    expect(asked).toEqual([
      '',
      period,
      period,
      '?from=2025-01-01&to=2025-12-31',
      '',
    ])
  })
  it('keeps the chosen period after a new record', async () => {
    const page = base + '?from=2025-01-01&to=2025-01-31'
    start(two, undefined, { page })
    await enter('1600.50', '5500', '2025-02-01')
    await save()
    expect(await screen.findByText('Record saved.')).toBeVisible()
    await waitFor(() =>
      expect(
        vi
          .mocked(fetch)
          .mock.calls.map(([url]) => String(url))
          .at(-1),
      ).toBe('/api' + base + '/balances?from=2025-01-01&to=2025-01-31'),
    )
    expect(
      screen.getByRole('button', { name: 'Period January 2025' }),
    ).toBeVisible()
  })
  it('ignores dates in the address that are not a period', async () => {
    start(two, undefined, { page: base + '?from=2025-02-01&to=2025-01-31' })
    expect(
      await screen.findByRole('button', { name: 'Period All time' }),
    ).toBeVisible()
  })
  it('accepts a decimal comma in Ukrainian', async () => {
    const writes = start(none, undefined, { language: 'uk' })
    await userEvent.type(
      await screen.findByLabelText('Баланс рахунку (USD)'),
      '1600,5',
    )
    await userEvent.type(screen.getByLabelText('Рівень S&P 500'), '5500,25')
    await userEvent.click(
      screen.getByRole('button', { name: 'Зберегти запис' }),
    )
    await screen.findByText('Запис збережено.')
    expect(
      screen.getByText(/^Останній запис: 1 лют\. 2025, 1\s600,50 USD\.$/),
    ).toBeVisible()
    expect(writes[0]).toMatchObject([
      'POST',
      '',
      { balanceUsd: '1600.5', indexLevel: '5500.25' },
    ])
  })
  it.each([
    ['1600.505', '5500'],
    ['1600', '55'],
    ['1600', '5,500.00'],
  ])('does not send %s and %s', async (balance, level) => {
    const writes = start(none)
    await enter(balance, level)
    await save()
    expect(screen.getByRole('alert')).toHaveTextContent(
      /^Enter the balance with up to 2 decimals/,
    )
    expect(writes).toEqual([])
  })
  it('asks to check a level far from the nearest record', async () => {
    start(two)
    await enter('1600', '690', '2025-02-03')
    expect(
      screen.getByText(/very different from 5,500.00 on Feb 1, 2025/),
    ).toBeVisible()
    await enter('1600', '5600')
    expect(screen.queryByText(/very different/)).toBeNull()
  })
  it('changes a record of the list', async () => {
    const writes = start(two, undefined, records)
    await openTab('Records: 2')
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Change the record of Feb 1, 2025',
      }),
    )
    expect(screen.queryByLabelText('Date')).toBeNull()
    expect(screen.getByLabelText('Account balance (USD)')).toHaveFocus()
    expect(screen.getByLabelText('Account balance (USD)')).toHaveValue('1600.5')
    await enter('1700', '5600')
    await save()
    expect(await screen.findByText('Record saved.')).toBeVisible()
    expect(writes).toEqual([
      ['PUT', '/2025-02-01', { balanceUsd: '1700', indexLevel: '5600' }],
    ])
    // The list is open again for the next change.
    expect(
      screen.getByRole('tab', { name: 'Records: 2', selected: true }),
    ).toBeVisible()
  })
  it('deletes a record only after the phrase is typed', async () => {
    const writes = start(two, () => Response.json(one), records)
    await openTab('Records: 2')
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Change the record of Feb 1, 2025',
      }),
    )
    const zone = within(screen.getByRole('region', { name: 'Danger zone' }))
    expect(
      zone.getByText(
        /record of Feb 1, 2025: 1,600.50 USD, S&P 500 5,500\.00\./,
      ),
    ).toBeVisible()
    await userEvent.click(zone.getByRole('button', { name: 'Delete record' }))
    expect(zone.getByRole('button', { name: 'Delete record' })).toBeDisabled()
    expect(writes).toEqual([])
    await userEvent.type(zone.getByRole('textbox'), 'delete record')
    await userEvent.click(zone.getByRole('button', { name: 'Delete record' }))
    expect(await screen.findByText('Record deleted.')).toBeVisible()
    expect(writes).toEqual([['POST', '/2025-02-01/delete', undefined]])
    expect(screen.getByText(/^Add one more record later/)).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Records: 1' })).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Record your balance' }),
    ).toHaveAttribute('href', base)
  })
  it('says when deposits may be missing', async () => {
    start({
      ...two,
      depositsKnownFrom: '2025-01-15',
      depositsKnownThrough: '2025-01-31',
    })
    expect(
      await screen.findByText(/Deposits are known through Jan 31, 2025\./),
    ).toBeVisible()
    expect(
      screen.getByText(/cash statement starts on Jan 15, 2025\./),
    ).toBeVisible()
    expect(
      screen.getByRole('link', {
        name: 'Import deposits and dividends from Freedom24',
      }),
    ).toHaveAttribute('href', base + '/cash/import')
  })
  it.each([
    ['2025-01-31', 'perf-note'],
    ['2025-01-01', 'perf-note'],
    ['2024-12-31', 'perf-warning'],
  ])('shows deposits known through %s as a %s', async (through, name) => {
    // The last record is from Feb 1, 2025.
    start({ ...two, depositsKnownThrough: through })
    expect(await screen.findByText(/Deposits are known through/)).toHaveClass(
      name,
      { exact: true },
    )
  })
  it('says when no deposits are known', async () => {
    start({ ...two, depositsKnownThrough: null })
    expect(
      await screen.findByText(/does not know your deposits yet/),
    ).toHaveClass('perf-warning')
  })
  it.each([
    [409, 'DateTaken', /already has a record/],
    [400, 'InvalidInput', /up to 2 decimals/],
    [409, 'Archived', /is archived/],
    [404, undefined, /could not be confirmed/],
    [500, undefined, /could not be confirmed/],
  ])('explains a refused change: %s %s', async (status, code, message) => {
    start(none, () => problem(status, code))
    await enter('1600', '5500')
    await save()
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByLabelText('S&P 500 level')).toHaveValue('5500')
  })
  it('filters the records by the same period as the result', async () => {
    start(two, undefined, records)
    await openTab('Records: 2')
    for (const name of ['Period All time', 'Month', 'February 2025'])
      await userEvent.click(screen.getByRole('button', { name }))
    await openTab('Records: 1')
    const list = screen.getByRole('region', { name: 'Records: 1' })
    expect(within(list).getByText('Feb 1, 2025')).toBeVisible()
    expect(within(list).queryByText('Jan 1, 2025')).toBeNull()
    await openTab('Your result')
    expect(
      screen.getByRole('button', { name: 'Period February 2025' }),
    ).toBeVisible()
  })
  it('only shows the records of an archived portfolio', async () => {
    start(two, undefined, {
      ...records,
      data: { ...portfolio, isArchived: true },
    })
    await openTab('Records: 2')
    const list = within(screen.getByRole('region', { name: 'Records: 2' }))
    expect(list.getByText('Feb 1, 2025')).toBeVisible()
    expect(list.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save record' })).toBeNull()
  })
  it('keeps the portfolio page short', async () => {
    start(two)
    expect(await screen.findByText('1,600.50 USD')).toBeVisible()
    expect(screen.queryByRole('table')).toBeNull()
    const links = (name: string) =>
      screen.getByRole('link', { name }).getAttribute('href')
    expect([
      links('Holdings'),
      links('Trade history'),
      links('Tax report'),
      links('Import trades'),
      links('Import deposits and dividends'),
      links('See or correct deposits and dividends'),
    ]).toEqual(
      [
        '/holdings',
        '/trades',
        '/tax-report',
        '/trades/import',
        '/cash/import',
        '/cash',
      ].map((page) => base + page),
    )
  })
  it('hides everything that changes an archived portfolio', async () => {
    start(two, undefined, { data: { ...portfolio, isArchived: true } })
    expect(await screen.findByText('1,600.50 USD')).toBeVisible()
    expect(screen.getByText('Archived')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Save record' })).toBeNull()
    expect(screen.queryByRole('link', { name: /^Import/ })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Restore portfolio' }),
    ).toBeVisible()
  })
  it('shows a dash when a share cannot be calculated', async () => {
    start(
      {
        ...two,
        summary: { ...two.summary, gainPercent: null, indexGainPercent: null },
      },
      undefined,
      records,
    )
    expect(
      await screen.findByRole('row', {
        name: 'Gain as a share of the total paid in — —',
      }),
    ).toBeVisible()
  })
  it('rejects an unexpected response', () => {
    for (const change of [
      { records: [{ ...first, date: '2025-1-1' }] },
      { records: [{ ...first, balanceUsd: 5 }] },
      { depositsKnownThrough: 'soon' },
      { periods: [{ from: '2025-01-01' }] },
      { summary: {} },
    ])
      expect(() => readBalances({ ...two, ...change })).toThrow()
  })
  it('checks numbers like the API', () => {
    expect(['0', '12.5', '999999999999.99'].every(validBalance)).toBe(true)
    expect(['', '-1', '1.234', '1e3'].some(validBalance)).toBe(false)
    expect(['500', '6845.5', '999999.1234'].every(validLevel)).toBe(true)
    expect(['499.99', '6845.12345', '1000001'].some(validLevel)).toBe(false)
  })
})
