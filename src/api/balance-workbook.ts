// Temporary, see pages/balance-import.tsx. Reads the first sheet of an .xlsx
// file in the browser. The file is never uploaded.
import { validBalance, validLevel } from './balances'

export type WorkbookRow = {
  date: string
  balanceUsd: string
  indexLevel: string
}
export type WorkbookResult = { rows: WorkbookRow[] } | { badRow: number }

async function unzip(file: ArrayBuffer) {
  const view = new DataView(file)
  const text = new TextDecoder()
  let end = file.byteLength - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('Not a ZIP file')
  const entries = new Map<string, () => Promise<string>>()
  let at = view.getUint32(end + 16, true)
  for (let left = view.getUint16(end + 10, true); left > 0; left--) {
    const method = view.getUint16(at + 10, true)
    const size = view.getUint32(at + 20, true)
    const nameLength = view.getUint16(at + 28, true)
    const local = view.getUint32(at + 42, true)
    const name = text.decode(new Uint8Array(file, at + 46, nameLength))
    entries.set(name, async () => {
      const start =
        local +
        30 +
        view.getUint16(local + 26, true) +
        view.getUint16(local + 28, true)
      const data = new Response(new Uint8Array(file, start, size))
      return method === 0
        ? data.text()
        : new Response(
            data.body!.pipeThrough(new DecompressionStream('deflate-raw')),
          ).text()
    })
    at +=
      46 +
      nameLength +
      view.getUint16(at + 30, true) +
      view.getUint16(at + 32, true)
  }
  return entries
}
const parse = (xml: string) =>
  new DOMParser().parseFromString(xml, 'application/xml')
const all = (parent: Document | Element, name: string) => [
  ...parent.getElementsByTagNameNS('*', name),
]
const content = (parent: Element) =>
  all(parent, 't')
    .map((part) => part.textContent)
    .join('')

/** Dates are either text that starts with the day, or Excel's day numbers. */
function day(value: string) {
  if (/^\d{4}-\d\d-\d\d/.test(value)) return value.slice(0, 10)
  const serial = Number(value)
  if (!value || !(serial > 1 && serial < 100_000)) return ''
  return new Date(Date.UTC(1899, 11, 30 + Math.floor(serial)))
    .toISOString()
    .slice(0, 10)
}
const rounded = (value: string, digits: number) =>
  value.trim() && Number.isFinite(Number(value))
    ? String(Number(Number(value).toFixed(digits)))
    : ''

/** Throws when the file has no readable Date, Balance and S&P500 columns. */
export async function readBalanceWorkbook(
  file: ArrayBuffer,
): Promise<WorkbookResult> {
  const entries = await unzip(file)
  const sheet = [...entries.keys()]
    .filter((name) => /^xl\/worksheets\/[^/]+\.xml$/.test(name))
    .sort()[0]
  if (!sheet) throw new Error('No sheet')
  const strings = all(
    parse((await entries.get('xl/sharedStrings.xml')?.()) ?? '<sst/>'),
    'si',
  ).map(content)
  const table = all(parse(await entries.get(sheet)!()), 'row').map((row) => ({
    number: Number(row.getAttribute('r')),
    cells: new Map(
      all(row, 'c').map((cell) => {
        const raw = all(cell, 'v')[0]?.textContent ?? ''
        const type = cell.getAttribute('t')
        return [
          cell.getAttribute('r')?.replace(/\d+$/, '') ?? '',
          type === 's'
            ? (strings[Number(raw)] ?? '')
            : type === 'inlineStr'
              ? content(cell)
              : raw,
        ]
      }),
    ),
  }))
  const head = table.shift()?.cells ?? new Map<string, string>()
  const [date, balance, level] = ['date', 'balance', 's&p500'].map((name) => {
    const column = [...head].find(
      ([, title]) => title.toLowerCase().replace(/\s/g, '') === name,
    )
    if (!column) throw new Error('No column')
    return column[0]
  }) as [string, string, string]
  // A later row of the same day replaces the earlier one.
  const days = new Map<string, WorkbookRow>()
  for (const { number, cells } of table) {
    const when = cells.get(date)?.trim()
    if (!when) continue
    const row = {
      date: day(when),
      balanceUsd: rounded(cells.get(balance) ?? '', 2),
      indexLevel: rounded(cells.get(level) ?? '', 4),
    }
    if (
      !row.date ||
      !validBalance(row.balanceUsd) ||
      !validLevel(row.indexLevel)
    )
      return { badRow: number }
    days.set(row.date, row)
  }
  if (days.size === 0) throw new Error('No rows')
  return { rows: [...days.values()].sort((a, b) => (a.date < b.date ? -1 : 1)) }
}
