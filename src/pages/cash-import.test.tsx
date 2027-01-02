import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import { maximumUploadBytes } from '../api/asset-import'
import { readCashPreview } from '../api/cash-import'
import { readCash } from '../api/performance'
import { createAppI18n } from '../i18n'
import { testAccount } from '../test/accounts'

const portfolio = {
  id: '019a0000-0000-7000-8000-000000000011',
  name: 'Invented portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id
const cashPath = '/api' + base + '/performance/cash'
const importPath = cashPath + '/import'
const row = (kind: string, amountUsd: string, change = {}) => ({
  kind,
  symbol: null as string | null,
  effectiveAtUtc: '2025-07-01T10:00:00Z',
  amountUsd,
  deductedUsd: '0',
  brokerOperationIds: '1' as string | null,
  ...change,
})
const dividend = (amountUsd: string, deductedUsd: string) =>
  row('NetDividend', amountUsd, { symbol: 'DEMO', deductedUsd })
const balance = {
  openingAtUtc: '2025-07-01T09:59:59Z',
  openingUsd: '0',
  cashUsd: '148.5',
  negativeOn: null as string | null,
}
const preview = {
  version: 'ABC',
  lastOperationAtUtc: '2025-12-24T14:30:00Z',
  knownThroughUtc: '2025-12-31T23:59:59Z' as string | null,
  missingAssets: [] as string[],
  unsupportedTickers: [] as string[],
  unsupportedOperations: [] as string[],
  totals: {
    deposits: '98',
    depositFees: '2',
    dividends: '17',
    withheldTax: '3',
    otherFees: '0.5',
  },
  unconvertedEur: '0',
  beforeOpening: 0,
  added: [
    row('Deposit', '98', { deductedUsd: '2', brokerOperationIds: '1 2' }),
    dividend('17', '3'),
    dividend('3', '-3'),
    dividend('-4', '0'),
    dividend('10', '-1'),
    row('Fee', '0.5'),
  ],
  updated: [
    {
      current: row('Deposit', '5', { brokerOperationIds: null }),
      file: row('Deposit', '5', {
        deductedUsd: '0.1',
        brokerOperationIds: '7 8',
      }),
    },
  ],
  unchanged: 4,
  notInFile: [] as unknown[],
  balance: balance as typeof balance | null,
  balanceAfterReplacement: balance as typeof balance | null,
  canImport: true,
  canReplace: false,
}
const book = (name: string, size = 10) => new File([new Uint8Array(size)], name)

function start(
  replies: Record<string, () => Response> = {},
  path = base + '/cash/import',
  data = portfolio,
) {
  const writes: { url: string; body: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/me')) return Response.json(testAccount)
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (init?.method) writes.push({ url, body: init.body })
      if (url === '/api' + base) return Response.json(data)
      if (url.endsWith('/dividends/exchange-rates/pending'))
        return Response.json({ pending: 3 })
      return replies[url]?.() ?? new Response(null, { status: 404 })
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
const show = (change = {}) => ({
  [importPath + '/preview']: () => Response.json({ ...preview, ...change }),
})
async function check(size?: number) {
  await userEvent.upload(
    await screen.findByLabelText('Cash flow file (.xlsx)'),
    book('cash_flow.xlsx', size),
  )
  const button = screen.getByRole('button', { name: 'Check files' })
  expect(button).toBeDisabled()
  await userEvent.upload(
    screen.getByLabelText('Trades file (.xlsx)'),
    book('Trades.xlsx', size),
  )
  await userEvent.click(button)
}
const zone = async () =>
  within(await screen.findByRole('region', { name: 'Danger zone' }))

describe('cash import', () => {
  it('shows totals, every change and the resulting cash before it saves', async () => {
    const writes = start({
      ...show(),
      [importPath]: () =>
        Response.json({ added: 6, updated: 1, deleted: 0, cashUsd: '148.5' }),
    })
    await check()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'New operations: 6. Changed operations: 1.',
    )
    expect(screen.getByText('Withheld tax').nextSibling).toHaveTextContent(
      '3 USD',
    )
    expect(screen.getByText('Cash after the import: 148.5 USD')).toBeVisible()
    expect(
      screen.getByText(
        /Compare it with your cash in Freedom24 on Dec 24, 2025/,
      ),
    ).toBeVisible()
    for (const text of [
      'Deposit · 98 USD',
      'Jul 1, 2025 · fee 2 USD · No. 1, 2',
      'DEMO · Net dividend · 17 USD',
      'Jul 1, 2025 · tax 3 USD · No. 1',
      'DEMO · Tax refund · 3 USD',
      'DEMO · Cancelled dividend · -4 USD',
      'DEMO · Net dividend · 10 USD',
      'Jul 1, 2025 · tax returned 1 USD · No. 1',
      'Broker fee · 0.5 USD',
    ])
      expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.getByText('Fee or tax: 0 USD → 0.1 USD')).toBeVisible()
    expect(screen.getByText(/: — → 7, 8$/)).toBeVisible()
    expect((await zone()).getByText(/There is nothing to delete/)).toBeVisible()
    expect((await zone()).queryByRole('button')).toBeNull()

    await userEvent.click(
      screen.getByRole('button', { name: 'Import operations: 7' }),
    )
    expect(
      await screen.findByText('Added: 6. Updated: 1. Deleted: 0.'),
    ).toBeVisible()
    expect(screen.getByText('Cash in the portfolio: 148.5 USD')).toBeVisible()
    expect(
      await screen.findByRole('button', {
        name: 'Get NBU rates for all dividends',
      }),
    ).toBeVisible()
    expect(writes.map(({ url }) => url)).toEqual([
      importPath + '/preview',
      importPath,
    ])
    const form = writes[1]!.body as FormData
    expect((form.get('file') as File).name).toBe('cash_flow.xlsx')
    expect((form.get('trades') as File).name).toBe('Trades.xlsx')
    expect([form.get('version'), form.get('replace')]).toEqual(['ABC', 'false'])
  })
  it('replaces everything only after the portfolio name is typed', async () => {
    const writes = start({
      ...show({
        added: [],
        updated: [],
        canImport: false,
        canReplace: true,
        notInFile: [row('Withdrawal', '40', { brokerOperationIds: null })],
        balanceAfterReplacement: { ...balance, cashUsd: '188.5' },
      }),
      [importPath]: () =>
        Response.json({ added: 0, updated: 0, deleted: 1, cashUsd: '188.5' }),
    })
    await check()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'There is nothing new to import from these files.',
    )
    expect(screen.queryByRole('button', { name: /^Import/ })).toBeNull()
    const danger = await zone()
    expect(danger.getByText('Withdrawal · 40 USD')).toBeVisible()
    expect(
      danger.getByText('Cash after the replacement: 188.5 USD'),
    ).toBeVisible()
    const button = () =>
      danger.getByRole('button', { name: 'Replace everything' })
    await userEvent.click(button())
    expect(button()).toBeDisabled()
    await userEvent.type(danger.getByRole('textbox'), portfolio.name)
    await userEvent.click(button())
    expect(
      await screen.findByText('Added: 0. Updated: 0. Deleted: 1.'),
    ).toBeVisible()
    expect((writes[1]!.body as FormData).get('replace')).toBe('true')
  })
  it('warns about cash that cannot be right and money that is not counted', async () => {
    start(
      show({
        added: [],
        updated: [],
        unconvertedEur: '12.5',
        beforeOpening: 3,
        balance: { ...balance, cashUsd: '-5', negativeOn: '2025-08-04' },
      }),
    )
    await check()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The cash falls below zero on Aug 4, 2025.',
    )
    expect(screen.getByText(/not included: 12\.5 EUR/)).toBeVisible()
    expect(screen.getByText(/already includes them: 3\./)).toBeVisible()
    // Nothing new, but the data is now complete for a longer period.
    expect(
      screen.getByText(/marked as complete through Dec 31, 2025\. If your/),
    ).toBeVisible()
    expect(
      screen.getByRole('button', { name: 'Mark as complete' }),
    ).toBeEnabled()
  })
  it('names everything that stops the import', async () => {
    start(
      show({
        missingAssets: ['AAA', 'BBB'],
        unsupportedTickers: ['FAKE.EU'],
        unsupportedOperations: ['Bank transfer (−USD)'],
        balance: null,
        balanceAfterReplacement: null,
      }),
    )
    await check()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'These files cannot be imported yet. Nothing was saved.',
    )
    for (const text of [/AAA, BBB$/, /FAKE\.EU$/, /Bank transfer \(−USD\)$/])
      expect(screen.getByText(text)).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Danger zone' })).toBeNull()
  })
  it.each([
    [400, 'InvalidRow', '12', /^Row 12 of the cash flow file/],
    [400, 'InvalidTradesRow', '4', /^Row 4 of the Trades file/],
    [400, 'UnsupportedFile', null, /^The first file is not/],
    [400, 'UnsupportedTradesFile', null, /^The second file is not/],
    [400, 'UnfundedConversion', '77', /^Currency exchange 77/],
    [400, 'NoOperations', null, /has no deposits/],
    [409, 'Changed', null, /changed after the check/],
    [413, null, null, /too large/],
    [500, null, null, /could not be confirmed/],
  ])('explains error %s %s', async (status, code, subject, text) => {
    start({
      [importPath + '/preview']: () =>
        Response.json({ status, code, subject }, { status }),
    })
    await check()
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
  })
  it('does not send files above the limit for both together', async () => {
    const writes = start()
    await check(maximumUploadBytes / 2 + 1)
    expect(await screen.findByRole('alert')).toHaveTextContent('too large')
    expect(writes).toEqual([])
  })
  it('is reached from the portfolio and closed for an archived one', async () => {
    start({}, base)
    await userEvent.click(
      await screen.findByRole('link', {
        name: 'Import deposits and dividends',
      }),
    )
    expect(await screen.findByLabelText('Cash flow file (.xlsx)')).toBeVisible()
  })
  it('offers nothing for an archived portfolio', async () => {
    start({}, undefined, { ...portfolio, isArchived: true })
    expect(
      await screen.findByRole('heading', { name: /^Import deposits/ }),
    ).toBeVisible()
    expect(screen.queryByLabelText('Cash flow file (.xlsx)')).toBeNull()
  })
  it('rejects a preview it cannot read exactly', () => {
    expect(readCashPreview(preview).added).toHaveLength(6)
    for (const change of [
      { version: '' },
      { added: [row('Gift', '1')] },
      { added: [row('Deposit', '1e3')] },
      { totals: {} },
      { unchanged: -1 },
      { canImport: 'yes' },
      { balance: { ...balance, negativeOn: 'soon' } },
    ])
      expect(() => readCashPreview({ ...preview, ...change })).toThrow()
  })
})

describe('imported movements in the cash statement', () => {
  const instrumentId = '019a0000-0000-7000-8000-000000000021'
  const saved = (kind: string, amountUsd: string, change = {}) => ({
    kind,
    amountUsd,
    effectiveAtOriginal: '2025-07-02T10:00:00Z',
    effectiveAtUtc: '2025-07-02T10:00:00Z',
    instrumentId: null as string | null,
    deductedUsd: '0',
    brokerOperationIds: null as string | null,
    symbol: null as string | null,
    ...change,
  })
  const statement = {
    revision: 1,
    openingAtUtc: '2025-07-01T09:59:59Z',
    openingUsd: '0',
    flowsConfirmedThroughUtc: '2025-12-24T14:30:00Z',
    dividendsConfirmedThroughUtc: '2025-12-24T14:30:00Z',
    movements: [
      saved('NetDividend', '-4', {
        instrumentId,
        symbol: 'DEMO',
        brokerOperationIds: '8',
      }),
      saved('Withdrawal', '40'),
      saved('Deposit', '98', { deductedUsd: '2', brokerOperationIds: '1 2' }),
    ],
  }
  async function open() {
    const writes = start(
      { [cashPath]: () => Response.json(statement) },
      base + '/cash',
    )
    const summary = await screen.findByText('Imported from Freedom24: 2')
    await userEvent.click(summary)
    return writes
  }
  const sent = (writes: { url: string; body: unknown }[]) =>
    (
      JSON.parse(String(writes.at(-1)!.body)) as {
        movements: Record<string, unknown>[]
      }
    ).movements

  it('filters the imported movements without saving the form around them', async () => {
    const writes = await open()
    const click = (name: string) =>
      userEvent.click(screen.getByRole('button', { name }))
    await click('Period All time')
    await click('Own dates')
    const [first, last] = [
      screen.getByLabelText('First day'),
      screen.getByLabelText('Last day'),
    ]
    await userEvent.clear(first)
    await userEvent.type(first, '2001-01-01')
    await userEvent.clear(last)
    await userEvent.type(last, '2001-12-31{Enter}')
    expect(screen.getByText('There is nothing in this period.')).toBeVisible()
    expect(screen.queryByText(/Cancelled dividend/)).toBeNull()
    await click('Period 2001')
    await click('All time')
    expect(screen.getByText(/Cancelled dividend/)).toBeVisible()
    expect(writes.filter(({ body }) => body)).toEqual([])
  })
  it('keeps broker data unchanged when something else is edited', async () => {
    const writes = await open()
    expect(screen.getByText('DEMO · Cancelled dividend · -4 USD')).toBeVisible()
    // Only the movement entered by hand has a form.
    expect(screen.getAllByRole('group', { name: /^Movement/ })).toHaveLength(1)
    const amount = screen.getByLabelText('Amount (USD)')
    await userEvent.clear(amount)
    await userEvent.type(amount, '45')
    await userEvent.click(
      screen.getByRole('button', { name: 'Save statement' }),
    )
    expect(sent(writes)).toMatchObject([
      {
        kind: 'NetDividend',
        amountUsd: '-4',
        instrumentId,
        brokerOperationIds: '8',
      },
      { kind: 'Withdrawal', amountUsd: '45', brokerOperationIds: null },
      { amountUsd: '98', deductedUsd: '2', brokerOperationIds: '1 2' },
    ])
  })
  it('removes one or all imported movements', async () => {
    const writes = await open()
    const save = () =>
      userEvent.click(screen.getByRole('button', { name: 'Save statement' }))
    const imported = screen.getAllByRole('button', { name: 'Remove' })
    await userEvent.click(imported[1]!)
    await save()
    expect(sent(writes).map(({ kind }) => kind)).toEqual([
      'NetDividend',
      'Withdrawal',
    ])
    await userEvent.click(
      screen.getByRole('button', { name: 'Remove all imported records' }),
    )
    await save()
    expect(sent(writes).map(({ kind }) => kind)).toEqual(['Withdrawal'])
  })
  it('accepts a negative amount only from the broker', () => {
    expect(readCash(statement).movements).toHaveLength(3)
    expect(() =>
      readCash({ ...statement, movements: [saved('NetDividend', '-4')] }),
    ).toThrow()
  })
})
