// Temporary, see pages/balance-import.tsx.
import { deflateRawSync } from 'node:zlib'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { readBalanceWorkbook } from '../api/balance-workbook'
import { App } from '../app/app'
import { AuthProvider } from '../auth/provider'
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
const path = '/api' + base + '/balances'

function zip(files: Record<string, string>) {
  const parts: Buffer[] = []
  const directory: Buffer[] = []
  let offset = 0
  for (const [name, content] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(content))
    const fields = Buffer.alloc(26)
    fields.writeUInt16LE(8, 4)
    fields.writeUInt32LE(data.length, 14)
    fields.writeUInt16LE(name.length, 22)
    const local = Buffer.concat([
      Buffer.from('PK\u0003\u0004'),
      fields,
      Buffer.from(name),
      data,
    ])
    const place = Buffer.alloc(14)
    place.writeUInt32LE(offset, 10)
    directory.push(
      Buffer.concat([
        Buffer.from('PK\u0001\u0002\u0014\u0000'),
        fields,
        place,
        Buffer.from(name),
      ]),
    )
    parts.push(local)
    offset += local.length
  }
  const list = Buffer.concat(directory)
  const end = Buffer.alloc(22)
  end.write('PK\u0005\u0006', 0, 'latin1')
  end.writeUInt16LE(directory.length, 10)
  end.writeUInt32LE(list.length, 12)
  end.writeUInt32LE(offset, 16)
  return new Uint8Array(Buffer.concat([...parts, list, end]))
}
// Texts are shared strings and numbers are plain values, as Excel saves them.
function workbook(...rows: string[][]) {
  const texts: string[] = []
  const cells = rows.map(
    (row, r) =>
      `<row r="${r + 1}">` +
      row
        .map((value, c) => {
          const place = String.fromCharCode(65 + c) + (r + 1)
          return value && !Number.isNaN(Number(value))
            ? `<c r="${place}"><v>${value}</v></c>`
            : `<c r="${place}" t="s"><v>${texts.push(value) - 1}</v></c>`
        })
        .join('') +
      '</row>',
  )
  const xml =
    'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
  return zip({
    'xl/worksheets/sheet1.xml': `<worksheet ${xml}><sheetData>${cells.join('')}</sheetData></worksheet>`,
    'xl/sharedStrings.xml': `<sst ${xml}>${texts.map((text) => `<si><t>${text.replace('&', '&amp;')}</t></si>`).join('')}</sst>`,
  })
}
const head = ['Date', 'Deposit', 'Balance', 'S&P500']
const read = (file: Uint8Array<ArrayBuffer>) => readBalanceWorkbook(file.buffer)
const rows = [
  ['2025-01-01 10:00:00', '0', '1000', '5000'],
  ['2025-02-01 09:00:00', '550', '1', '5400'],
  ['2025-02-01 18:00:00', '0', '1600.4999999999998', '5500.25'],
]

function start(write: (row: { date: string }) => Response, data = portfolio) {
  const writes: unknown[] = []
  const empty = {
    depositsKnownFrom: null,
    depositsKnownThrough: null,
    records: [],
    periods: [],
    summary: null,
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/me')) return Response.json(testAccount)
      if (url.endsWith('/csrf')) return Response.json({ token: 'fresh' })
      if (url === '/api' + base) return Response.json(data)
      if (url !== path) return new Response(null, { status: 404 })
      if (!init?.method) return Response.json(empty)
      const row = JSON.parse(String(init.body))
      writes.push(row)
      const answer = write(row)
      return answer.ok ? Response.json(empty) : answer
    }),
  )
  render(
    <I18nextProvider i18n={createAppI18n('en')}>
      <MemoryRouter initialEntries={[base + '/balances/import']}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </I18nextProvider>,
  )
  return writes
}
const choose = async (file: Uint8Array<ArrayBuffer>) =>
  userEvent.upload(
    await screen.findByLabelText('Excel file (.xlsx)'),
    new File([file], 'balances.xlsx'),
  )
const ok = () => new Response()

describe('balance import from Excel', () => {
  it('reads the last row of each day and ignores other columns', async () => {
    expect(await read(workbook(head, ...rows))).toEqual({
      rows: [
        { date: '2025-01-01', balanceUsd: '1000', indexLevel: '5000' },
        { date: '2025-02-01', balanceUsd: '1600.5', indexLevel: '5500.25' },
      ],
    })
  })
  it('reads Excel day numbers', async () => {
    expect(
      await read(workbook(head, ['45658.75', '0', '10', '5000'])),
    ).toMatchObject({ rows: [{ date: '2025-01-01' }] })
  })
  it.each([
    ['2025-01-01', '0', '', '5000'],
    ['2025-01-01', '0', '-5', '5000'],
    ['2025-01-01', '0', '5', '50'],
    ['tomorrow', '0', '5', '5000'],
  ])('names a row it cannot use: %s, %s, %s, %s', async (...bad) => {
    expect(await read(workbook(head, rows[0]!, bad))).toEqual({ badRow: 3 })
  })
  it('refuses other files', async () => {
    for (const file of [
      new Uint8Array(100),
      zip({ 'other.xml': '<x/>' }),
      workbook(['Day', 'Value'], ['2025-01-01', '5']),
      workbook(head),
    ])
      await expect(read(file)).rejects.toThrow()
  })
  it('shows the rows, then adds them one by one', async () => {
    const writes = start(ok)
    await choose(workbook(head, ...rows))
    expect(
      await screen.findByText('New records: 2. Already in ZiApp: 0.'),
    ).toBeVisible()
    expect(screen.getByRole('cell', { name: '1,600.50' })).toBeVisible()
    expect(writes).toEqual([])
    await userEvent.click(
      screen.getByRole('button', { name: 'Add records: 2' }),
    )
    expect(await screen.findByText('Records added: 2.')).toBeVisible()
    expect(writes).toEqual([
      { date: '2025-01-01', balanceUsd: '1000', indexLevel: '5000' },
      { date: '2025-02-01', balanceUsd: '1600.5', indexLevel: '5500.25' },
    ])
    expect(
      screen.getByRole('link', { name: 'Back to the portfolio' }),
    ).toHaveAttribute('href', base)
  })
  it('continues after a failure without adding a record twice', async () => {
    let broken = true
    const writes = start(({ date }) =>
      date === '2025-02-01' && broken
        ? new Response(null, { status: 500 })
        : ok(),
    )
    await choose(workbook(head, ...rows))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add records: 2' }),
    )
    expect(
      await screen.findByText(/^Records added before the problem: 1\./),
    ).toBeVisible()
    expect(screen.getByText('Already in ZiApp, will not change')).toBeVisible()
    broken = false
    await userEvent.click(
      screen.getByRole('button', { name: 'Add records: 1' }),
    )
    expect(await screen.findByText('Records added: 2.')).toBeVisible()
    expect(writes).toHaveLength(3)
  })
  it('skips a day that was saved in the meantime', async () => {
    start(({ date }) =>
      date === '2025-01-01'
        ? Response.json({ status: 409, code: 'DateTaken' }, { status: 409 })
        : ok(),
    )
    await choose(workbook(head, ...rows))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Add records: 2' }),
    )
    expect(await screen.findByText('Records added: 1.')).toBeVisible()
  })
  it('explains unusable files', async () => {
    start(ok)
    await choose(new Uint8Array(50))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /^This file cannot be read/,
    )
    await choose(workbook(head, ['2025-01-01', '0', '5', '5']))
    expect(await screen.findByText(/^Row 2 has no valid/)).toBeVisible()
  })
  it('is closed for an archived portfolio', async () => {
    start(ok, { ...portfolio, isArchived: true })
    expect(await screen.findByText(/is archived/)).toBeVisible()
    expect(screen.queryByLabelText('Excel file (.xlsx)')).toBeNull()
  })
})
