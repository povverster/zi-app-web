import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
import { maximumUploadBytes, readAssetPreview } from '../api/asset-import'
import { createAppI18n } from '../i18n'
import { importResources } from '../i18n/import-resources'
import { testAccount, testAdmin } from '../test/accounts'

const asset = {
  id: '019a0000-0000-7000-8000-000000000003',
  symbol: 'KNOWN',
  exchangeCode: 'NYSE',
  name: 'Known Company',
  type: 'Stock',
  currencyCode: 'USD',
  isin: null,
}
const preview = {
  missing: [
    { symbol: 'AAA', name: 'Invented Fund ETF' },
    { symbol: 'BBB', name: null },
  ],
  existing: [asset],
  unsupportedTickers: ['FAKE.EU'],
  renamed: [],
  notInFiles: [],
}
const renamed = {
  id: asset.id,
  symbol: 'KNOWN',
  name: 'Known Company',
  fileName: 'Renamed Company',
}
const unused = {
  id: '019a0000-0000-7000-8000-000000000004',
  symbol: 'EXTRA',
  name: 'Extra Fund',
  isUsed: false,
  splits: 2,
}
const previewPath = '/api/instruments/import/preview'
const addPath = '/api/instruments/import'
const book = (name: string, size = 10) => new File([new Uint8Array(size)], name)

function start(
  replies: Record<string, () => Response> = {},
  account = testAdmin,
  path = '/instruments/import',
) {
  const writes: { url: string; init: RequestInit }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/me')) return Response.json(account)
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (init?.method) writes.push({ url, init })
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
async function check(...files: File[]) {
  await userEvent.upload(
    await screen.findByLabelText('Excel files (.xlsx)'),
    files,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Check files' }))
}
async function complete(symbol: string, type: string, name?: string) {
  const group = within(screen.getByRole('group', { name: symbol }))
  if (name) await userEvent.type(group.getByLabelText('Instrument name'), name)
  await userEvent.selectOptions(group.getByLabelText('Exchange code'), 'ARCA')
  await userEvent.selectOptions(group.getByLabelText('Instrument type'), type)
}

describe('asset import', () => {
  it('uploads the chosen files, then adds only the selected assets', async () => {
    const added = { ...asset, symbol: 'BBB', name: 'Second Company' }
    const writes = start({
      [previewPath]: () => Response.json(preview),
      [addPath]: () =>
        Response.json({ added: [added], renamed: 0, deleted: 0 }),
    })
    await check(book('Trades.xlsx'), book('cash_flow.xlsx'))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Missing from the catalog: 2',
    )
    expect(screen.getByText(/cannot be added: FAKE\.EU/)).toBeVisible()
    expect(screen.getByText('Already in the catalog: 1')).toBeVisible()
    const upload = writes[0]!
    expect(upload.url).toBe(previewPath)
    // Setting a content type by hand would lose the multipart boundary.
    expect(upload.init.headers).toEqual({
      Accept: 'application/json',
      'X-CSRF-TOKEN': 'fresh',
    })
    expect(
      (upload.init.body as FormData)
        .getAll('files')
        .map((file) => (file as File).name),
    ).toEqual(['Trades.xlsx', 'cash_flow.xlsx'])
    expect(
      within(screen.getByRole('group', { name: 'AAA' })).getByLabelText(
        'Instrument name',
      ),
    ).toHaveValue('Invented Fund ETF')

    await userEvent.click(screen.getByRole('checkbox', { name: 'Add AAA' }))
    await complete('BBB', 'Stock', ' Second Company ')
    await userEvent.click(
      screen.getByRole('button', { name: 'Save selected assets: 1' }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Added: 1. Renamed: 0. Deleted: 0.',
    )
    expect(screen.getByRole('link', { name: /^BBB/ })).toHaveAttribute(
      'href',
      '/instruments/' + added.id + '/splits',
    )
    expect(writes).toHaveLength(2)
    expect(JSON.parse(String(writes[1]!.init.body))).toEqual({
      instruments: [
        {
          symbol: 'BBB',
          exchangeCode: 'ARCA',
          name: 'Second Company',
          type: 'Stock',
          isin: null,
        },
      ],
      names: [],
      delete: [],
    })
  })
  it('does not send incomplete assets and cannot add an empty selection', async () => {
    const writes = start({ [previewPath]: () => Response.json(preview) })
    await check(book('Trades.xlsx'))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Save selected assets: 2' }),
    )
    expect(writes).toHaveLength(1)
    for (const symbol of ['AAA', 'BBB'])
      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Add ' + symbol }),
      )
    expect(
      screen.getByRole('button', { name: 'Save selected assets: 0' }),
    ).toBeDisabled()
  })
  it('keeps the typed details when nothing was added', async () => {
    start({
      [previewPath]: () => Response.json({ ...preview, existing: [] }),
      [addPath]: () =>
        Response.json({ code: 'Duplicate', subject: 'BBB' }, { status: 409 }),
    })
    await check(book('Trades.xlsx'))
    await screen.findByRole('status')
    await complete('AAA', 'Etf')
    await complete('BBB', 'Stock', 'Second Company')
    await userEvent.click(
      screen.getByRole('button', { name: 'Save selected assets: 2' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'BBB or its ISIN is already in the catalog, or repeats in this list. Nothing was changed.',
    )
    expect(
      within(screen.getByRole('group', { name: 'BBB' })).getByLabelText(
        'Instrument name',
      ),
    ).toHaveValue('Second Company')
  })
  it('offers new names and keeps the catalog name when the box is cleared', async () => {
    const second = { ...renamed, id: unused.id, symbol: 'OTHER' }
    const writes = start({
      [previewPath]: () =>
        Response.json({ ...preview, missing: [], renamed: [renamed, second] }),
      [addPath]: () => Response.json({ added: [], renamed: 1, deleted: 0 }),
    })
    await check(book('cash_flow.xlsx'))
    expect(
      (await screen.findAllByText('Known Company → Renamed Company'))[0],
    ).toBeVisible()
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Rename OTHER' }),
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Save selected assets: 1' }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent('Renamed: 1.')
    expect(JSON.parse(String(writes[1]!.init.body))).toEqual({
      instruments: [],
      names: [{ id: asset.id, name: 'Renamed Company' }],
      delete: [],
    })
  })
  it('deletes the listed assets only after the typed confirmation', async () => {
    const writes = start({
      [previewPath]: () =>
        Response.json({ ...preview, missing: [], notInFiles: [unused] }),
      [addPath]: () => Response.json({ added: [], renamed: 0, deleted: 1 }),
    })
    await check(book('Trades.xlsx'))
    const zone = within(
      await screen.findByRole('region', { name: 'Danger zone' }),
    )
    expect(zone.getByText(/Deleted data cannot be restored/)).toBeVisible()
    expect(zone.getByText('EXTRA · Extra Fund')).toBeVisible()
    expect(
      zone.getByText('Recorded splits that will be deleted: 2'),
    ).toBeVisible()
    const open = zone.getByRole('button', { name: 'Replace the catalog' })
    await userEvent.click(open)
    const submit = zone.getByRole('button', { name: 'Replace the catalog' })
    const input = zone.getByLabelText('Type “delete assets” to confirm')
    await userEvent.type(input, 'delete')
    expect(submit).toBeDisabled()
    expect(writes).toHaveLength(1)
    await userEvent.type(input, ' assets')
    await userEvent.click(submit)
    expect(await screen.findByRole('status')).toHaveTextContent('Deleted: 1.')
    expect(JSON.parse(String(writes[1]!.init.body))).toEqual({
      instruments: [],
      names: [],
      delete: [unused.id],
    })
  })
  it('does not offer a replacement while one of the assets is in use', async () => {
    start({
      [previewPath]: () =>
        Response.json({
          ...preview,
          missing: [],
          notInFiles: [unused, { ...unused, symbol: 'HELD', isUsed: true }],
        }),
    })
    await check(book('Trades.xlsx'))
    const zone = within(
      await screen.findByRole('region', { name: 'Danger zone' }),
    )
    expect(zone.getByRole('alert')).toHaveTextContent(
      'they cannot be deleted: HELD.',
    )
    expect(zone.queryByRole('button')).toBeNull()
  })
  it('explains that an asset came into use after the check', async () => {
    start({
      [previewPath]: () =>
        Response.json({ ...preview, missing: [], notInFiles: [unused] }),
      [addPath]: () =>
        Response.json({ code: 'InUse', subject: 'EXTRA' }, { status: 409 }),
    })
    await check(book('Trades.xlsx'))
    const zone = within(
      await screen.findByRole('region', { name: 'Danger zone' }),
    )
    await userEvent.click(
      zone.getByRole('button', { name: 'Replace the catalog' }),
    )
    await userEvent.type(
      zone.getByLabelText('Type “delete assets” to confirm'),
      'delete assets{Enter}',
    )
    expect(await zone.findByRole('alert')).toHaveTextContent(
      'Trades or dividends already use EXTRA. Nothing was changed.',
    )
  })
  it('names the file that is not a broker export', async () => {
    start({
      [previewPath]: () =>
        Response.json(
          { code: 'UnsupportedFile', subject: 'balance.xlsx' },
          { status: 400 },
        ),
    })
    await check(book('Trades.xlsx'), book('balance.xlsx'))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /“balance\.xlsx” is not a Freedom24 Trades or cash flow export/,
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
  it('refuses oversized files before uploading them', async () => {
    const writes = start()
    await check(book('Trades.xlsx', maximumUploadBytes), book('more.xlsx', 1))
    expect(await screen.findByRole('alert')).toHaveTextContent('2 MB in total')
    expect(writes).toEqual([])
  })
  it.each([
    [[asset], 'The catalog already has every US asset from these files.'],
    [[], 'These files do not name any stocks or ETFs.'],
  ])('explains when nothing is missing', async (existing, text) => {
    start({
      [previewPath]: () =>
        Response.json({
          ...preview,
          missing: [],
          existing,
          notInFiles: [unused],
        }),
    })
    await check(book('Trades.xlsx'))
    expect(await screen.findByRole('status')).toHaveTextContent(text)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    // Files without any asset must never offer to delete the whole catalog.
    expect(!!screen.queryByRole('region', { name: 'Danger zone' })).toBe(
      !!existing.length,
    )
  })
  it('is offered in the catalog to administrators only', async () => {
    start({}, testAdmin, '/instruments')
    expect(
      await screen.findByRole('link', {
        name: 'Import assets from broker files',
      }),
    ).toHaveAttribute('href', '/instruments/import')
  })
  it('returns an administrator to this page after signing in', async () => {
    let signedIn = false
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
        if (url.endsWith('/login')) signedIn = true
        return signedIn
          ? Response.json(testAdmin)
          : new Response(null, { status: 401 })
      }),
    )
    render(
      <I18nextProvider i18n={createAppI18n('en')}>
        <MemoryRouter initialEntries={['/instruments/import']}>
          <AuthProvider>
            <App />
          </AuthProvider>
        </MemoryRouter>
      </I18nextProvider>,
    )
    await userEvent.type(
      await screen.findByLabelText('Email address'),
      testAdmin.email,
    )
    await userEvent.type(screen.getByLabelText('Password'), 'Any!Password123')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(await screen.findByLabelText('Excel files (.xlsx)')).toBeVisible()
  })
  it('is restricted for regular users', async () => {
    start({}, testAccount)
    expect(
      await screen.findByRole('heading', { name: 'Access restricted' }),
    ).toBeVisible()
    expect(screen.queryByLabelText('Excel files (.xlsx)')).toBeNull()
  })
  it('rejects malformed previews and keeps placeholders in every language', () => {
    for (const raw of [
      null,
      {},
      { ...preview, missing: [{ symbol: '', name: null }] },
      { ...preview, existing: [{}] },
      { ...preview, unsupportedTickers: [1] },
      { ...preview, renamed: undefined },
      { ...preview, renamed: [{ ...renamed, fileName: null }] },
      { ...preview, notInFiles: [{ ...unused, isUsed: undefined }] },
    ])
      expect(() => readAssetPreview(raw)).toThrow()
    const marks = (text: string) => text.match(/\{\{\w+\}\}/g) ?? []
    for (const [key, text] of Object.entries(importResources.en))
      for (const language of ['uk', 'ru'] as const)
        expect(
          marks(
            importResources[language][key as keyof typeof importResources.en],
          ),
          key,
        ).toEqual(marks(text))
  })
})
