import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import { createAppI18n } from '../i18n'
import { testAccount } from '../test/accounts'
import { bytesOf, readWorkbook } from '../test/read-workbook'
import {
  complete,
  emptyReport,
  growth,
  income,
  lossReport,
  report,
} from '../test/tax-report'

const portfolio = {
  id: growth.id,
  name: growth.name,
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const one = '/portfolios/' + portfolio.id + '/tax-report'
type Answer = unknown | (() => Response)
const years = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019]

/** Answers the report requests in order. The last answer is repeated. */
function start(
  answers: Answer[],
  {
    page = '/tax-report',
    language = 'en',
    missingDates = [] as string[],
  }: { page?: string; language?: 'en' | 'uk'; missingDates?: string[] } = {},
) {
  const requests: string[] = []
  let count = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/me')) return Response.json(testAccount)
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (url === '/api/portfolios/' + portfolio.id)
        return Response.json(portfolio)
      if (url.endsWith('/exchange-rates/pending'))
        return Response.json({ pending: 3 })
      if (url.endsWith('/exchange-rates/resolve-pending'))
        return Response.json({
          resolved: 3 - missingDates.length,
          pending: missingDates.length,
          nextAfter: null,
          missingDates,
        })
      if (url === '/api/tax-report/years') return Response.json(years)
      if (url.startsWith('/api/tax-report?')) {
        requests.push(url.slice('/api/tax-report?'.length))
        const answer = answers[Math.min(count++, answers.length - 1)]
        return typeof answer === 'function' ? answer() : Response.json(answer)
      }
      return new Response(null, { status: 404 })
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
  return requests
}
const button = (name: string) => screen.findByRole('button', { name })
const choose = async (...names: string[]) => {
  for (const name of names) await userEvent.click(await button(name))
}
const generate = async () =>
  userEvent.click(await button('Generate tax report'))
const rows = (name: string) =>
  within(screen.getByRole('table', { name }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent).join(' | '))
const openTab = async (name: string) =>
  userEvent.click(await screen.findByRole('tab', { name }))
const tabs = () => screen.getAllByRole('tab').map((item) => item.textContent)
const warnings = () =>
  [...document.querySelectorAll('.perf-warning')].map((p) => p.textContent)
const metrics = () =>
  [...document.querySelectorAll('.perf-metrics div')].map(
    (item) => item.textContent,
  )

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['Date'],
    now: new Date('2026-02-10T12:00:00Z'),
  })
  return () => vi.useRealTimers()
})

const options = (name: string) =>
  [...screen.getByLabelText<HTMLSelectElement>(name).options].map(
    ({ value }) => value,
  )
it('offers the periods from the first year with records until today', async () => {
  start([])
  const items = () =>
    within(document.querySelector<HTMLElement>('.period-list')!)
      .getAllByRole('listitem')
      .map((item) => item.textContent)
  await choose('Period 2025')
  expect(items()).toEqual([
    'All time',
    'Previous month',
    'Current month',
    'Month',
    'Quarter',
    'Year',
    'Own dates',
  ])
  await choose('Year')
  expect(items()).toEqual(years.map(String))
  await choose('Back: Year', 'Quarter')
  expect(items()).toHaveLength(7 * 4 + 1)
  expect(items()[0]).toBe('Q1 2026')
  await choose('Back: Quarter', 'Month')
  expect(items()).toHaveLength(7 * 12 + 2)
  expect(items()[0]).toBe('February 2026')
})
it('adds the year of the address to the years of the tax settings', async () => {
  start([], { page: '/tax-settings/2015' })
  expect(await screen.findByLabelText('Report year')).toHaveValue('2015')
  expect(options('Report year')).toEqual([...years.map(String), '2015'])
})
it('can load the years again', async () => {
  start([])
  const answer = vi.mocked(fetch).getMockImplementation()!
  vi.mocked(fetch).mockImplementation(async (url, init) =>
    url === '/api/tax-report/years'
      ? new Response(null, { status: 500 })
      : answer(url, init),
  )
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(screen.queryByRole('button', { name: /^Period/ })).toBeNull()
  vi.mocked(fetch).mockImplementation(answer)
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await button('Period 2025')).toBeVisible()
})
it('generates the last finished year for all portfolios with one click', async () => {
  const requests = start([complete(report)])
  expect(
    await screen.findByRole('heading', {
      level: 1,
      name: 'Tax report for all portfolios',
    }),
  ).toBeVisible()
  expect(await button('Period 2025')).toBeVisible()
  expect(requests).toEqual([])
  await generate()
  const title = await screen.findByRole('heading', {
    name: 'Tax report for 2025',
  })
  expect(title).toHaveFocus()
  expect(requests).toEqual(['from=2025-01-01&to=2025-12-31'])
  expect(metrics()).toEqual([
    'Profit or loss from sales2,179.00 UAH',
    'Dividends before tax498.00 UAH',
    'Total tax to pay529.72 UAH',
  ])
  expect(rows('Tax for 2025')).toEqual([
    'Sales | 2,179.00 | -179.00 | 2,000.00 | 360.0018% | 100.005% | 460.00',
    'Dividends | 498.00 | — | 498.00 | 44.829% | 24.905% | 69.72',
    'Total | 529.72',
  ])
  expect(rows('Totals')).toEqual([
    'Invented growth | USD | 375.00 | 300.00 | 3.00 | 72.00 | 10.00 | 1.00',
    'UAH | 15,375.00 | 12,200.00 | 122.50 | 3,052.50 | 415.00 | —',
    'Invented income | USD | 80.00 | 100.00 | 2.00 | -22.00 | 2.00 | -0.30',
    'UAH | 3,360.00 | 4,150.00 | 83.50 | -873.50 | 83.00 | —',
    'Total | USD | 455.00 | 400.00 | 5.00 | 50.00 | 12.00 | 0.70',
    'UAH | 18,735.00 | 16,350.00 | 206.00 | 2,179.00 | 498.00 | —',
  ])
  // The download, the warnings and the exact amounts belong to all tabs.
  expect(tabs()).toEqual([
    'Summary',
    'Sales by asset',
    'Sales: 2',
    'Dividends by asset',
    'Dividends: 4',
  ])
  await openTab('Sales by asset')
  expect(rows('Sales by asset in 2025')).toEqual([
    'ACME | Invented company | 3,360.00 | 4,233.50 | -873.50',
    'FUND | Invented fund | 15,375.00 | 12,322.50 | 3,052.50',
    'Total |  | 18,735.00 | 16,556.00 | 2,179.00',
  ])
  expect(screen.queryByText('Total tax to pay')).toBeNull()
  // A single year is already in the title.
  expect(screen.queryByRole('heading', { name: '2025' })).toBeNull()
  await openTab('Sales: 2')
  expect(rows('Invented growth · Sales: 1')).toEqual([
    'May 20, 2025NBU rate 41.0000 | FUND | Jan 10, 2025NBU rate 40.0000 | 2 | USD | 250.00 | 200.00 | 2.00 | 48.00',
    'UAH | 10,250.00 | 8,000.00 | 81.00 | 2,169.00',
    'May 20, 2025NBU rate 41.0000 | FUND | Feb 10, 2025NBU rate 42.0000 | 1 | USD | 125.00 | 100.00 | 1.00 | 24.00',
    'UAH | 5,125.00 | 4,200.00 | 41.50 | 883.50',
  ])
  expect(rows('Invented income · Sales: 1')).toHaveLength(2)
  await openTab('Dividends by asset')
  expect(rows('Dividends by asset in 2025')).toEqual([
    'ACME | Invented company | -2.00 | -84.00 | -0.30',
    'FUND | Invented fund | 10.00 | 415.00 | 1.00',
    'No asset | — | 4.00 | 167.00 | 0.00',
    'Total |  | 12.00 | 498.00 | 0.70',
  ])
  await openTab('Dividends: 4')
  expect(rows('Invented growth · Dividends: 2')).toEqual([
    'Jun 2, 2025 | FUND | 10.00 | 41.5000 | 415.00 | 1.50',
    'Jun 3, 2025 | FUNDTax refund | 0.00 | — | 0.00 | -0.50',
  ])
  expect(rows('Invented income · Dividends: 2')).toEqual([
    'Jul 1, 2025 | No asset | 4.00 | 41.7500 | 167.00 | 0.00',
    'Aug 1, 2025 | ACMECancelled dividend | -2.00 | 42.0000 | -84.00 | -0.30',
  ])
  // Only the portfolio whose cash statement does not cover the year has a warning.
  expect(warnings()).toEqual([
    'Invented income: Your cash statement starts on Feb 1, 2025. Earlier dividends are missing. ' +
      'Dividends are known through Nov 30, 2025. Import newer files to add later ones. ' +
      'Import deposits and dividends from Freedom24',
  ])
  expect(screen.queryByText(/reduces the profit from sales/)).toBeNull()
})

it.each([
  // An export on December 31 does not cover that day yet.
  ['2025-12-30', 'perf-note'],
  ['2025-11-30', 'perf-note'],
  ['2025-11-29', 'perf-warning'],
])('shows dividends known through %s as a %s', async (through, name) => {
  start([
    complete({
      ...report,
      portfolios: report.portfolios.map((item, index) => ({
        ...item,
        dividendsFrom: null,
        dividendsThrough: index ? through : '2025-12-31',
      })),
    }),
  ])
  await generate()
  expect(await screen.findByText(/Dividends are known through/)).toHaveClass(
    name,
    { exact: true },
  )
})

it('covers one portfolio, and an exact view shows every decimal', async () => {
  const requests = start(
    [
      complete({
        ...report,
        sales: { ...growth.sales, profitUah: '3052.5000000001' },
        dividends: growth.dividends,
        portfolios: [growth],
      }),
    ],
    { page: '/portfolios/' + portfolio.id },
  )
  await userEvent.click(await screen.findByRole('link', { name: 'Tax report' }))
  await generate()
  await screen.findByRole('heading', { name: 'Tax report for 2025' })
  expect(requests).toEqual([
    'from=2025-01-01&to=2025-12-31&portfolioId=' + portfolio.id,
  ])
  expect(rows('Totals')).toEqual([
    'USD | 375.00 | 300.00 | 3.00 | 72.00 | 10.00 | 1.00',
    'UAH | 15,375.00 | 12,200.00 | 122.50 | 3,052.50 | 415.00 | —',
  ])
  expect(warnings()).toEqual([])
  await userEvent.click(
    screen.getByLabelText('Show exact amounts without rounding'),
  )
  expect(metrics()[0]).toBe('Profit or loss from sales3052.5000000001 UAH')
  await openTab('Sales: 1')
  expect(rows('Sales: 1')).toHaveLength(4)
  // The choice covers all tabs, and the tab already names the only portfolio's table.
  expect(rows('Sales: 1')[1]).toBe('UAH | 10250 | 8000 | 81 | 2169')
  expect(screen.queryByRole('heading', { name: 'Sales: 1' })).toBeNull()
  expect(
    screen.getByText(/A tax return covers all your portfolios/).lastChild,
  ).toHaveAttribute('href', '/tax-report')
})

it('takes any period of the menu and keeps it in the address', async () => {
  const requests = start([complete(emptyReport)])
  await choose('Period 2025', 'Quarter', 'Q4 2025')
  // Nothing is calculated before the button is pressed.
  expect(requests).toEqual([])
  await generate()
  await screen.findByText('There are no sales and no dividends in this period.')
  expect(screen.queryByRole('tab')).toBeNull()
  await choose('Period Q4 2025', 'Previous month')
  await generate()
  await waitFor(() => expect(requests).toHaveLength(2))
  await choose('Period January 2026', 'All time')
  await generate()
  await waitFor(() => expect(requests).toHaveLength(3))

  await choose('Period All time', 'Own dates')
  const [first, last] = [
    screen.getByLabelText('First day'),
    screen.getByLabelText('Last day'),
  ]
  await userEvent.clear(first)
  await userEvent.type(first, '2025-03-02')
  await userEvent.clear(last)
  await userEvent.type(last, '2025-03-01')
  await choose('Apply')
  expect(screen.getByRole('alert')).toHaveTextContent('Enter both days')
  await userEvent.clear(first)
  await userEvent.type(first, '2025-03-01{Enter}')
  expect(screen.queryByRole('alert')).toBeNull()
  await generate()
  await waitFor(() => expect(requests).toHaveLength(4))
  expect(requests).toEqual([
    'from=2025-10-01&to=2025-12-31',
    'from=2026-01-01&to=2026-01-31',
    // Whole years, so that losses go over to the next year.
    'from=2019-01-01&to=2026-12-31',
    'from=2025-03-01&to=2025-03-01',
  ])
})
it('explains dates of the address that the report does not support', async () => {
  start([() => Response.json({ code: 'InvalidInput' }, { status: 400 })], {
    page: '/tax-report?from=2040-01-01&to=2040-12-31',
  })
  await choose('Period 2040', 'Period 2040')
  await generate()
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'from the year 2000 to the end of this year',
  )
})

it('says when the tax is an estimate', async () => {
  start([complete(lossReport)])
  await generate()
  expect(
    await screen.findByRole('heading', {
      name: 'Tax report: Jan 1, 2026 – Mar 31, 2026',
    }),
  ).toBeVisible()
  expect(rows('Tax for 2026')[0]).toBe(
    'Sales | -873.50 | 0.00 | 0.0018% | 0.005% | 0.00',
  )
  expect(warnings()).toEqual([
    'The tax for 2026 is an estimate, because the period covers only a part of the year. It leaves out losses from earlier years. For a tax return, generate the full year.',
    'This period has not ended yet, so the amounts can still change.',
    'Invented income: Some dividends may be missing. Import deposits and dividends from Freedom24',
  ])
  expect(screen.queryByText(/reduces the profit from sales/)).toBeNull()
  expect(tabs()).toEqual(['Summary', 'Sales by asset', 'Sales: 1'])
})

it('keeps the open tab in the next report and names several years', async () => {
  const other = { ...report.assetSales[0]!, year: 2024 }
  start([
    complete(report),
    complete({
      ...report,
      generatedAtUtc: '2026-02-10T10:05:00Z',
      from: '2024-01-01',
      assetSales: [other, report.assetSales[0]],
    }),
    complete(emptyReport),
    complete({
      ...report,
      assetSales: [],
      assetDividends: [],
      portfolios: [],
    }),
  ])
  await generate()
  await openTab('Sales by asset')
  await generate()
  expect(await screen.findByRole('heading', { name: '2024' })).toBeVisible()
  expect(screen.getByRole('heading', { name: '2025' })).toBeVisible()
  expect(rows('Sales by asset in 2024')).toHaveLength(3)
  // Without sales the tab is gone, so the summary opens.
  await generate()
  await screen.findByText('There are no sales and no dividends in this period.')
  await generate()
  expect(await screen.findByText('Total tax to pay')).toBeVisible()
})

it('names the loss that is left for later years', async () => {
  const last = lossReport.years[0]!
  start([
    complete({
      ...lossReport,
      to: '2026-12-31',
      years: [{ ...last, earlierLossUah: '0', nextYearsLossUah: '-873.5' }],
    }),
  ])
  await generate()
  expect(
    await screen.findByText(
      'The loss of 873.50 UAH left after 2026 reduces the profit from sales in later years.',
    ),
  ).toBeVisible()
  expect(warnings()[0]).toMatch(/has not ended yet/)
})

it('gets missing NBU rates and then shows the report by itself', async () => {
  const missing = {
    portfolioId: growth.id,
    portfolioName: growth.name,
    isArchived: false,
    trades: 2,
    dividends: 0,
  }
  const requests = start([
    { ...complete(null), missingRates: [missing] },
    complete(report),
  ])
  await generate()
  expect(
    await screen.findByRole('heading', { name: 'Some NBU rates are missing' }),
  ).toBeVisible()
  expect(
    screen.getByText(/Without a rate: trades 2, dividends 0/),
  ).toBeVisible()
  expect(screen.queryByText('Total tax to pay')).toBeNull()
  await userEvent.click(await button('Get NBU rates for all trades'))
  expect(
    await screen.findByRole('heading', { name: 'Tax report for 2025' }),
  ).toBeVisible()
  expect(requests).toEqual([
    'from=2025-01-01&to=2025-12-31',
    'from=2025-01-01&to=2025-12-31',
  ])
})

it('keeps the explanation when the National Bank has no rate yet', async () => {
  const result = {
    ...complete(null),
    missingRates: [
      {
        portfolioId: growth.id,
        portfolioName: growth.name,
        isArchived: false,
        trades: 0,
        dividends: 1,
      },
    ],
  }
  const requests = start([result], { missingDates: ['2026-02-10'] })
  await generate()
  await userEvent.click(await button('Get NBU rates for all dividends'))
  await waitFor(() => expect(requests).toHaveLength(2))
  expect(await screen.findByText(/Feb 10, 2026/)).toBeVisible()
  expect(screen.queryByText('Total tax to pay')).toBeNull()
})

it('asks to restore an archived portfolio before its trades get rates', async () => {
  start([
    {
      ...complete(null),
      missingRates: [
        {
          portfolioId: income.id,
          portfolioName: income.name,
          isArchived: true,
          trades: 1,
          dividends: 0,
        },
      ],
    },
  ])
  await generate()
  expect(
    await screen.findByRole('link', { name: 'Open portfolio' }),
  ).toHaveAttribute('href', '/portfolios/' + income.id)
  expect(
    screen.queryByRole('button', { name: 'Get NBU rates for all trades' }),
  ).toBeNull()
})

it('links to every year without tax rates', async () => {
  start([{ ...complete(null), yearsWithoutTaxRates: [2024, 2025] }])
  await generate()
  expect(
    await screen.findByRole('link', { name: 'Enter tax rates for 2024' }),
  ).toHaveAttribute('href', '/tax-settings/2024')
  expect(
    screen.getByRole('link', { name: 'Enter tax rates for 2025' }),
  ).toHaveAttribute('href', '/tax-settings/2025')
})

it('removes an earlier report when a new one fails, and can try again', async () => {
  const failed = () => Response.json({ code: 'InvalidLedger' }, { status: 409 })
  start([complete(report), failed, complete(report)])
  await generate()
  await screen.findByText('Total tax to pay')
  await generate()
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'The report cannot be calculated from these trades.',
  )
  expect(screen.queryByText('Total tax to pay')).toBeNull()
  await generate()
  expect(await screen.findByText('Total tax to pay')).toBeVisible()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('never shows a report that is not what the server calculates', async () => {
  start([complete({ ...report, totalTaxUah: 529.72 })])
  await generate()
  expect(await screen.findByRole('alert')).toBeVisible()
  expect(screen.queryByText('Total tax to pay')).toBeNull()
})

async function download(name: string) {
  let file: Blob | undefined
  let fileName = ''
  vi.stubGlobal(
    'URL',
    Object.assign(URL, {
      createObjectURL: (blob: Blob) => {
        file = blob
        return 'blob:report'
      },
      revokeObjectURL: () => {},
    }),
  )
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(function (this: HTMLAnchorElement) {
      fileName = this.download
    })
  await userEvent.click(await button(name))
  click.mockRestore()
  return { fileName, sheets: readWorkbook(await bytesOf(file!)) }
}
it('downloads the report on the page as an Excel file', async () => {
  const requests = start([complete(report)])
  await generate()
  const { fileName, sheets } = await download('Download Excel file')
  expect(fileName).toBe('Tax report for all portfolios 2025.xlsx')
  expect(Object.keys(sheets)).toEqual([
    'Summary',
    'Sales by asset',
    'Sales',
    'Dividends by asset',
    'Dividends',
  ])
  expect(sheets['Sales by asset']).toEqual([
    {
      A: 'Year',
      B: 'Asset',
      C: 'Asset name',
      D: 'Sold for, UAH',
      E: 'Bought for (with fees), UAH',
      F: 'Profit or loss, UAH',
    },
    // prettier-ignore
    { A: 2025, B: 'ACME', C: 'Invented company', D: 3360, E: 4233.5, F: -873.5 },
    // prettier-ignore
    { A: 2025, B: 'FUND', C: 'Invented fund', D: 15375, E: 12322.5, F: 3052.5 },
    { A: 'Total 2025', D: 18735, E: 16556, F: 2179 },
  ])
  expect(sheets['Summary']).toEqual([
    { A: 'Tax report for 2025' },
    { A: 'Tax report for all portfolios' },
    { A: 'Created', B: 46063 },
    {
      A: 'Invented income: Your cash statement starts on Feb 1, 2025. Earlier dividends are missing.',
    },
    {
      A: 'Invented income: Dividends are known through Nov 30, 2025. Import newer files to add later ones.',
    },
    {
      A: 'Every amount uses the NBU rate of its own day. Fees reduce the profit. Tax withheld abroad does not reduce the tax.',
    },
    {},
    {
      A: 'Year',
      B: 'Income from',
      C: 'Income or loss, UAH',
      D: 'Loss from earlier years, UAH',
      E: 'Taxed amount, UAH',
      F: 'Income tax, %',
      G: 'Income tax, UAH',
      H: 'Military levy, %',
      I: 'Military levy, UAH',
      J: 'Total, UAH',
    },
    // prettier-ignore
    { A: 2025, B: 'Sales', C: 2179, D: -179, E: 2000, F: 18, G: 360, H: 5, I: 100, J: 460 },
    // prettier-ignore
    { A: 2025, B: 'Dividends', C: 498, E: 498, F: 9, G: 44.82, H: 5, I: 24.9, J: 69.72 },
    { A: 'Total tax to pay', J: 529.72 },
    {},
    {
      A: 'Portfolio',
      B: 'Currency',
      C: 'Sold for',
      D: 'Bought for',
      E: 'Fees',
      F: 'Profit or loss',
      G: 'Dividends before tax',
      H: 'Tax withheld abroad',
    },
    // prettier-ignore
    { A: 'Invented growth', B: 'USD', C: 375, D: 300, E: 3, F: 72, G: 10, H: 1 },
    // prettier-ignore
    { A: 'Invented growth', B: 'UAH', C: 15375, D: 12200, E: 122.5, F: 3052.5, G: 415 },
    // prettier-ignore
    { A: 'Invented income', B: 'USD', C: 80, D: 100, E: 2, F: -22, G: 2, H: -0.3 },
    // prettier-ignore
    { A: 'Invented income', B: 'UAH', C: 3360, D: 4150, E: 83.5, F: -873.5, G: 83 },
    { A: 'Total', B: 'USD', C: 455, D: 400, E: 5, F: 50, G: 12, H: 0.7 },
    { A: 'Total', B: 'UAH', C: 18735, D: 16350, E: 206, F: 2179, G: 498 },
  ])
  const sales = sheets['Sales']!
  expect(sales).toHaveLength(5)
  expect(Object.values(sales[0]!)).toEqual([
    'Portfolio',
    'Asset',
    'Asset name',
    'Quantity',
    'Bought',
    'NBU rate',
    'Sold',
    'NBU rate',
    'Sold for, USD',
    'Sold for, UAH',
    'Bought for, USD',
    'Bought for, UAH',
    'Fees, USD',
    'Fees, UAH',
    'Profit or loss, USD',
    'Profit or loss, UAH',
  ])
  expect(Object.values(sales[1]!)).toEqual([
    'Invented growth',
    'FUND',
    'Invented fund',
    2,
    45667,
    40,
    45797,
    41,
    250,
    10250,
    200,
    8000,
    2,
    81,
    48,
    2169,
  ])
  // The totals stand in the columns of their amounts.
  // prettier-ignore
  expect(sales[4]).toEqual({ B: 'Total', I: 455, J: 18735, K: 400, L: 16350, M: 5, N: 206, O: 50, P: 2179 })
  expect(sheets['Dividends by asset']).toEqual([
    {
      A: 'Year',
      B: 'Asset',
      C: 'Asset name',
      D: 'Before tax, USD',
      E: 'Before tax, UAH',
      F: 'Tax withheld abroad, USD',
    },
    { A: 2025, B: 'ACME', C: 'Invented company', D: -2, E: -84, F: -0.3 },
    { A: 2025, B: 'FUND', C: 'Invented fund', D: 10, E: 415, F: 1 },
    { A: 2025, B: 'No asset', D: 4, E: 167, F: 0 },
    { A: 'Total 2025', D: 12, E: 498, F: 0.7 },
  ])
  expect(sheets['Dividends']).toEqual([
    {
      A: 'Portfolio',
      B: 'Date',
      C: 'Asset',
      D: 'Asset name',
      E: 'Note',
      F: 'Before tax, USD',
      G: 'NBU rate',
      H: 'Before tax, UAH',
      I: 'Tax withheld abroad, USD',
    },
    // prettier-ignore
    { A: 'Invented growth', B: 45810, C: 'FUND', D: 'Invented fund', F: 10, G: 41.5, H: 415, I: 1.5 },
    // prettier-ignore
    { A: 'Invented growth', B: 45811, C: 'FUND', D: 'Invented fund', E: 'Tax refund', F: 0, H: 0, I: -0.5 },
    // prettier-ignore
    { A: 'Invented income', B: 45839, C: 'No asset', F: 4, G: 41.75, H: 167, I: 0 },
    // prettier-ignore
    { A: 'Invented income', B: 45870, C: 'ACME', D: 'Invented company', E: 'Cancelled dividend', F: -2, G: 42, H: -84, I: -0.3 },
    { B: 'Total', F: 12, H: 498, I: 0.7 },
  ])
  // The file is made from the report on the page. Nothing is calculated again or saved.
  expect(requests).toHaveLength(1)
})
it('downloads one portfolio in the chosen language', async () => {
  start([complete(lossReport)], { page: one, language: 'uk' })
  await userEvent.click(await button('Сформувати податковий звіт'))
  const { fileName, sheets } = await download('Завантажити файл Excel')
  expect(fileName).toBe(
    'Податковий звіт 2026-01-01 - 2026-03-31 Invented growth.xlsx',
  )
  expect(Object.keys(sheets)).toEqual([
    'Підсумок',
    'Продажі за активами',
    'Продажі',
    'Дивіденди за активами',
    'Дивіденди',
  ])
  expect(sheets['Підсумок']!.slice(0, 6).map((row) => row.A)).toEqual([
    'Податковий звіт: 1 січ. 2026 – 31 бер. 2026',
    'Invented growth',
    'Створено',
    expect.stringContaining('Податок за 2026 рік приблизний'),
    expect.stringContaining('Цей період ще не завершився'),
    'Деяких дивідендів може бракувати.',
  ])
  // Without a column for the portfolio every other column moves to the left.
  // prettier-ignore
  expect(sheets['Продажі']!.at(-1)).toEqual({ A: 'Разом', H: 80, I: 3360, J: 100, K: 4150, L: 2, M: 83.5, N: -22, O: -873.5 })
  expect(sheets['Дивіденди']!.at(-1)).toEqual({ A: 'Разом', E: 0, G: 0, H: 0 })
})
