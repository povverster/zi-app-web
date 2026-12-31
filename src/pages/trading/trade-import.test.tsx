import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../../app/app'
import { AuthProvider } from '../../auth/provider'
import { maximumUploadBytes } from '../../api/asset-import'
import { readTradeImport, readTradePreview } from '../../api/trade-import'
import { createAppI18n } from '../../i18n'
import { testAccount } from '../../test/accounts'

const portfolio = {
  id: '019a0000-0000-7000-8000-000000000011',
  name: 'Invented portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T00:00:00Z',
}
const base = '/portfolios/' + portfolio.id + '/trades'
const importPath = '/api' + base + '/import'
const trade = (number: string | null, change = {}) => ({
  id: null as string | null,
  symbol: 'DEMO',
  side: 'Buy',
  executedAtUtc: '2025-01-15T14:30:05Z',
  quantity: '2',
  unitPriceUsd: '10.5',
  feeUsd: '1',
  brokerTransactionId: number,
  ...change,
})
const saved = (number: string | null, change = {}) =>
  trade(number, { id: 'saved-' + number, ...change })
const preview = {
  version: 'ABC',
  firstTradeAtUtc: '2025-01-15T14:30:05Z',
  lastTradeAtUtc: '2025-06-30T14:30:05Z',
  currencyExchanges: 3,
  missingAssets: [] as string[],
  unsupportedTickers: [] as string[],
  added: [trade('101'), trade('102', { side: 'Sell' })],
  updated: [{ current: saved('103'), file: trade('103', { feeUsd: '3' }) }],
  keptCorrections: [] as unknown[],
  unchanged: 7,
  notInFile: [] as unknown[],
  oversold: [] as string[],
  oversoldAfterReplacement: [] as string[],
}
const book = (size = 10) => new File([new Uint8Array(size)], 'Trades.xlsx')

function start(
  replies: Record<string, () => Response> = {},
  path = base + '/import',
  row = portfolio,
) {
  const writes: { url: string; form: FormData }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/me')) return Response.json(testAccount)
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (init?.method) writes.push({ url, form: init.body as FormData })
      if (url === '/api/portfolios/' + portfolio.id) return Response.json(row)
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
async function check(file = book()) {
  await userEvent.upload(
    await screen.findByLabelText('Trades file (.xlsx)'),
    file,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Check file' }))
}
const zone = async () =>
  within(await screen.findByRole('region', { name: 'Danger zone' }))

describe('trade import', () => {
  it('shows every change before it adds and updates trades', async () => {
    const writes = start({
      ...show(),
      [importPath]: () => Response.json({ added: 2, updated: 1, deleted: 0 }),
    })
    await check()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'New trades: 2. Changed trades: 1.',
    )
    expect(
      screen.getByText(
        'Already in the portfolio without changes: 7. Skipped currency exchanges: 3.',
      ),
    ).toBeVisible()
    expect(screen.getByText('DEMO · Sell · 2 × 10.5 USD')).toBeInTheDocument()
    expect(screen.getByText('Jan 15, 2025 · No. 102')).toBeInTheDocument()
    expect(screen.getByText('Fee (USD): 1 → 3')).toBeVisible()
    expect((await zone()).getByText(/There is nothing to delete/)).toBeVisible()
    expect((await zone()).queryByRole('button')).toBeNull()

    await userEvent.click(
      screen.getByRole('button', { name: 'Import trades: 3' }),
    )
    expect(
      await screen.findByText('Added: 2. Updated: 1. Deleted: 0.'),
    ).toBeVisible()
    expect(writes.map(({ url }) => url)).toEqual([
      importPath + '/preview',
      importPath,
    ])
    const { form } = writes[1]!
    expect((form.get('file') as File).name).toBe('Trades.xlsx')
    expect([form.get('version'), form.get('replace')]).toEqual(['ABC', 'false'])
  })
  it('replaces trades only after the portfolio name is typed', async () => {
    const writes = start({
      ...show({
        added: [],
        updated: [],
        keptCorrections: [
          {
            current: saved('104', { unitPriceUsd: '11' }),
            file: trade('104'),
          },
        ],
        notInFile: [
          saved(null, {
            symbol: 'TYPED',
            executedAtUtc: '2024-05-06T14:00:00Z',
          }),
          saved('105', { executedAtUtc: '2025-02-03T14:00:00Z' }),
        ],
      }),
      [importPath]: () => Response.json({ added: 0, updated: 1, deleted: 2 }),
    })
    await check()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'There is nothing new to import',
    )
    expect(screen.queryByRole('button', { name: /^Import trades/ })).toBeNull()
    expect(
      screen.getByText('Corrected by you, left as they are: 1'),
    ).toBeVisible()
    const danger = await zone()
    expect(danger.getByText(/Deleted trades cannot be restored/)).toBeVisible()
    expect(
      danger.getByText(/Jan 15, 2025 – Jun 30, 2025\): 1\. To keep them/),
    ).toBeVisible()
    expect(danger.getByText('TYPED · Buy · 2 × 10.5 USD')).toBeVisible()

    await userEvent.click(
      danger.getByRole('button', { name: 'Replace all trades' }),
    )
    expect(
      danger.getByText(/will be deleted: 2\. .*overwritten: 1\. This cannot/),
    ).toBeVisible()
    const submit = danger.getByRole('button', { name: 'Replace all trades' })
    expect(submit).toBeDisabled()
    await userEvent.type(
      danger.getByLabelText('Type “Invented portfolio” to confirm'),
      'Invented portfolio',
    )
    expect(writes).toHaveLength(1)
    await userEvent.click(submit)
    expect(
      await screen.findByText('Added: 0. Updated: 1. Deleted: 2.'),
    ).toBeVisible()
    expect(writes[1]!.form.get('replace')).toBe('true')
  })
  it('stops when an administrator has to add assets first', async () => {
    start(show({ missingAssets: ['AAA', 'BBB'], unsupportedTickers: ['X.EU'] }))
    await check()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'This file cannot be imported yet. Nothing was saved.',
    )
    expect(
      screen.getByText(/Ask an administrator to add them.*: AAA, BBB$/),
    ).toBeVisible()
    expect(screen.getByText(/only US market assets.*: X\.EU$/)).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Danger zone' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Import/ })).toBeNull()
  })
  it('names the assets with too few purchases for each option', async () => {
    start(show({ oversold: ['DEMO'], notInFile: [saved('105')] }))
    await check()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'More units of DEMO would be sold than bought before.',
    )
    expect(screen.queryByRole('button', { name: /^Import/ })).toBeNull()
    expect(
      (await zone()).getByRole('button', { name: 'Replace all trades' }),
    ).toBeEnabled()
  })
  it.each([
    [{ code: 'InvalidRow', subject: '12' }, 400, /^Row 12 of the file/],
    [{ code: 'UnsupportedFile' }, 400, /not a Freedom24 Trades export/],
    [{ code: 'NoTrades' }, 400, /no stock or ETF trades/],
    [{}, 500, /could not be confirmed/],
  ])('explains a refused file: %o', async (body, status, text) => {
    start({ [importPath + '/preview']: () => Response.json(body, { status }) })
    await check()
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
  })
  it('asks for a new check when the portfolio changed', async () => {
    start({
      ...show(),
      [importPath]: () => Response.json({ code: 'Changed' }, { status: 409 }),
    })
    await check()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Import trades: 3' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nothing was imported. Check the file again.',
    )
  })
  it('refuses an oversized file before uploading it', async () => {
    const writes = start()
    await check(book(maximumUploadBytes + 1))
    expect(await screen.findByRole('alert')).toHaveTextContent('2 MB')
    expect(writes).toEqual([])
  })
  it('is linked from an active portfolio', async () => {
    start({}, '/portfolios/' + portfolio.id)
    const group = within(
      await screen.findByRole('region', { name: 'Add trades' }),
    )
    expect(
      group.getByRole('link', { name: 'Import trades from Freedom24' }),
    ).toHaveAttribute('href', base + '/import')
    expect(group.getByRole('link', { name: 'Record a trade' })).toHaveAttribute(
      'href',
      base + '/new',
    )
    expect(group.getByText(/the check lists them/)).toBeVisible()
  })
  it('is not linked from an archived portfolio', async () => {
    start({}, '/portfolios/' + portfolio.id, { ...portfolio, isArchived: true })
    expect(await screen.findByRole('region', { name: 'View' })).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Add trades' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Restore portfolio' }),
    ).toBeVisible()
  })
  it('is closed for an archived portfolio', async () => {
    start({}, base + '/import', { ...portfolio, isArchived: true })
    expect(
      await screen.findByRole('heading', {
        name: 'Import trades from Freedom24',
      }),
    ).toBeVisible()
    expect(screen.queryByLabelText('Trades file (.xlsx)')).toBeNull()
  })
  it('rejects malformed answers', () => {
    for (const raw of [
      null,
      {},
      { ...preview, version: null },
      { ...preview, unchanged: '7' },
      { ...preview, added: [trade('1', { side: 'Split' })] },
      { ...preview, notInFile: [trade('1', { executedAtUtc: 'soon' })] },
      { ...preview, updated: [{ current: trade('1') }] },
      { ...preview, oversold: [1] },
    ])
      expect(() => readTradePreview(raw)).toThrow()
    expect(() => readTradeImport({ added: 1, updated: 1 })).toThrow()
  })
})
