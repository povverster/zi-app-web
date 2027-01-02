import { crc32 } from 'node:zlib'

const trades = [
  'Number',
  'Date',
  'Settlement',
  'Ticker',
  'Direction',
  'Quantity',
  'Price',
  'Amount',
  'Currency',
  'Profit',
  'Fee',
  'Commission currency',
]
const cash = [
  'Operation №',
  'Date',
  'Direction',
  'Comment',
  'Amount',
  'Currency',
]
// Invented rows only. Never copy a real broker export into this repository.
export const tradesWorkbook = (...tickers: string[]) =>
  workbook([
    trades,
    ...tickers.map((ticker, i) => [
      String(9000 + i),
      '45000.5',
      '45001',
      ticker,
      ' Buy ',
      '2',
      '10.5',
      '21',
      'USD',
      '0',
      '1.02',
      'USD',
    ]),
  ])
type Row = {
  number: number
  ticker: string
  day?: number
  side?: 'Buy' | 'Sell'
  quantity?: number
  price?: number
  fee?: number
}
// Day 0 is 2025-07-01, 14:00 UTC. The European summer needs no time correction.
export const tradeRows = (...rows: Row[]) =>
  workbook([
    trades,
    ...rows.map(
      ({
        number,
        ticker,
        day = 0,
        side = 'Buy',
        quantity = 2,
        price = 10,
        fee = 1,
      }) => [
        String(number),
        String(45839 + day + 14 / 24),
        String(45840 + day),
        ticker,
        ' ' + side + ' ',
        String(quantity),
        String(price),
        String(quantity * price),
        'USD',
        '0',
        String(fee),
        'USD',
      ],
    ),
  ])
type CashRow = {
  number: number
  direction: string
  amount: number
  day?: number
  comment?: string
  currency?: string
}
// The cash flow file uses the same days and times as the trades above.
export const cashRows = (...rows: CashRow[]) => exportedAt(null, ...rows)
/** The broker writes into the file when it was created, such as 2026-01-01T10:00:00Z. */
export const exportedAt = (created: string | null, ...rows: CashRow[]) =>
  workbook(
    [
      cash,
      ...rows.map(
        ({
          number,
          direction,
          amount,
          day = 0,
          comment = '',
          currency = 'USD',
        }) => [
          String(number),
          String(45839 + day + 12 / 24),
          direction,
          comment,
          String(amount),
          currency,
        ],
      ),
    ],
    created,
  )
export const cashWorkbook = (...comments: string[]) =>
  workbook([
    cash,
    ...comments.map((comment, i) => [
      String(8000 + i),
      '45000.5',
      'Dividends',
      comment,
      '1.5',
      'USD',
    ]),
  ])

export function workbook(rows: string[][], created: string | null = null) {
  const escape = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const cells = rows.map(
    (row, r) =>
      `<row r="${r + 1}">` +
      row
        .map(
          (text, c) =>
            `<c r="${String.fromCharCode(65 + c)}${r + 1}" t="inlineStr"><is><t>${escape(text)}</t></is></c>`,
        )
        .join('') +
      '</row>',
  )
  return zip([
    [
      'xl/worksheets/sheet1.xml',
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${cells.join('')}</sheetData></worksheet>`,
    ],
    ...(created
      ? [
          [
            'docProps/core.xml',
            `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dcterms="http://purl.org/dc/terms/"><dcterms:created>${created}</dcterms:created></cp:coreProperties>`,
          ] as const,
        ]
      : []),
  ])
}
// Uncompressed entries are enough for the API's reader and need no ZIP package.
function zip(entries: (readonly [name: string, content: string])[]) {
  const files: Buffer[] = []
  const directory: Buffer[] = []
  const size = (parts: Buffer[]) =>
    parts.reduce((total, part) => total + part.length, 0)
  for (const [name, content] of entries) {
    const offset = Buffer.alloc(14)
    offset.writeUInt32LE(size(files), 10)
    const { local, entry } = stored(name, content, offset)
    files.push(local)
    directory.push(entry)
  }
  const end = Buffer.alloc(22)
  end.write('PK\u0005\u0006', 0, 'latin1')
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(size(directory), 12)
  end.writeUInt32LE(size(files), 16)
  return Buffer.concat([...files, ...directory, end])
}
function stored(name: string, content: string, offset: Buffer) {
  const file = Buffer.from(name)
  const data = Buffer.from(content)
  const shared = Buffer.alloc(26)
  shared.writeUInt16LE(20, 0)
  shared.writeUInt32LE(crc32(data), 10)
  shared.writeUInt32LE(data.length, 14)
  shared.writeUInt32LE(data.length, 18)
  shared.writeUInt16LE(file.length, 22)
  const local = Buffer.concat([
    Buffer.from('PK\u0003\u0004'),
    shared,
    file,
    data,
  ])
  const entry = Buffer.concat([
    Buffer.from('PK\u0001\u0002\u0014\u0000'),
    shared,
    offset,
    file,
  ])
  return { local, entry }
}
