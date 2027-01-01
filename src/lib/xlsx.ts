/** A cell of an Excel sheet. Null leaves the cell empty. */
export type Cell = { value: string; style: keyof typeof styles } | null
export type Sheet = {
  name: string
  /** Column widths in characters. */
  widths: number[]
  rows: Cell[][]
  /** Keeps this many top rows in view. */
  frozen?: number
}

// The position of each style in the cellXfs list below.
const styles = {
  text: 0,
  title: 1,
  head: 2,
  bold: 3,
  date: 4,
  number: 0,
  money: 5,
  moneyBold: 6,
  rate: 7,
}
const isText = { text: true, title: true, head: true, bold: true } as Record<
  string,
  boolean
>
const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const office = 'http://schemas.openxmlformats.org/officeDocument/2006'
const packages = 'http://schemas.openxmlformats.org/package/2006'
const sheetType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.'
const header = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const styleSheet =
  `${header}<styleSheet xmlns="${main}">` +
  '<numFmts count="1"><numFmt numFmtId="164" formatCode="0.0000######"/></numFmts>' +
  '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="14"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="3"><fill><patternFill patternType="none"/></fill>' +
  '<fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFF1F5EF"/></patternFill></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="8">' +
  [
    'numFmtId="0" fontId="0" fillId="0"',
    'numFmtId="0" fontId="1" fillId="0" applyFont="1"',
    'numFmtId="0" fontId="2" fillId="2" applyFont="1" applyFill="1" applyAlignment="1"',
    'numFmtId="0" fontId="2" fillId="0" applyFont="1"',
    'numFmtId="14" fontId="0" fillId="0" applyNumberFormat="1"',
    'numFmtId="4" fontId="0" fillId="0" applyNumberFormat="1"',
    'numFmtId="4" fontId="2" fillId="0" applyFont="1" applyNumberFormat="1"',
    'numFmtId="164" fontId="0" fillId="0" applyNumberFormat="1"',
  ]
    .map((xf) =>
      xf.includes('Alignment')
        ? `<xf ${xf} borderId="0" xfId="0"><alignment vertical="top" wrapText="1"/></xf>`
        : `<xf ${xf} borderId="0" xfId="0"/>`,
    )
    .join('') +
  '</cellXfs></styleSheet>'

const escape = (text: string) =>
  text
    // XML cannot hold control characters.
    .replace(/\p{Cc}/gu, ' ')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
/** Excel counts days from the end of 1899. */
const serial = (day: string) =>
  String((Date.parse(day) - Date.UTC(1899, 11, 30)) / 86_400_000)

// Text is always written as text, so a name can never become a formula.
function cellXml(cell: Cell, column: number, row: number) {
  if (!cell) return ''
  const at = `r="${String.fromCharCode(65 + column)}${row + 1}" s="${styles[cell.style]}"`
  if (isText[cell.style])
    return `<c ${at} t="inlineStr"><is><t xml:space="preserve">${escape(cell.value)}</t></is></c>`
  const value = cell.style === 'date' ? serial(cell.value) : cell.value
  if (!/^-?\d+(\.\d+)?$/.test(value)) throw new Error('Not a number')
  return `<c ${at}><v>${value}</v></c>`
}
function sheetXml({ widths, rows, frozen }: Sheet) {
  return (
    `${header}<worksheet xmlns="${main}">` +
    '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
    (frozen
      ? '<sheetViews><sheetView workbookViewId="0">' +
        `<pane ySplit="${frozen}" topLeftCell="A${frozen + 1}" activePane="bottomLeft" state="frozen"/>` +
        '</sheetView></sheetViews>'
      : '') +
    '<cols>' +
    widths
      .map(
        (width, i) =>
          `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`,
      )
      .join('') +
    '</cols><sheetData>' +
    rows
      .map(
        (row, r) =>
          `<row r="${r + 1}">${row.map((cell, c) => cellXml(cell, c, r)).join('')}</row>`,
      )
      .join('') +
    '</sheetData><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>'
  )
}

const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++)
    value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1
  return value
})
function crc32(data: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of data) crc = crcTable[(crc ^ byte) & 255]! ^ (crc >>> 8)
  return ~crc >>> 0
}
// The files are stored without compression. That needs no package, and a report stays small.
function zip(files: [name: string, content: string][]) {
  const encoder = new TextEncoder()
  const parts: Uint8Array<ArrayBuffer>[] = []
  const directory: Uint8Array<ArrayBuffer>[] = []
  let offset = 0
  let directorySize = 0
  const block = (size: number, fill: (view: DataView) => void) => {
    const data = new Uint8Array(size)
    fill(new DataView(data.buffer))
    return data
  }
  for (const [fileName, content] of files) {
    const name = encoder.encode(fileName)
    const data = encoder.encode(content)
    const crc = crc32(data)
    // The same fields follow the signature in both places.
    const shared = (view: DataView, at: number) => {
      view.setUint16(at, 20, true)
      view.setUint16(at + 8, 0x21, true) // 1980-01-01, the first ZIP date.
      view.setUint32(at + 10, crc, true)
      view.setUint32(at + 14, data.length, true)
      view.setUint32(at + 18, data.length, true)
      view.setUint16(at + 22, name.length, true)
    }
    parts.push(
      block(30, (view) => {
        view.setUint32(0, 0x04034b50, true)
        shared(view, 4)
      }),
      name,
      data,
    )
    const start = offset
    directory.push(
      block(46, (view) => {
        view.setUint32(0, 0x02014b50, true)
        view.setUint16(4, 20, true)
        shared(view, 6)
        view.setUint32(42, start, true)
      }),
      name,
    )
    offset += 30 + name.length + data.length
    directorySize += 46 + name.length
  }
  const end = block(22, (view) => {
    view.setUint32(0, 0x06054b50, true)
    view.setUint16(8, files.length, true)
    view.setUint16(10, files.length, true)
    view.setUint32(12, directorySize, true)
    view.setUint32(16, offset, true)
  })
  return [...parts, ...directory, end]
}

/** Creates an Excel file in the browser. */
export function createWorkbook(sheets: Sheet[]) {
  const numbered = sheets.map((sheet, i) => ({ sheet, number: i + 1 }))
  const relation = (id: number, type: string, target: string) =>
    `<Relationship Id="rId${id}" Type="${office}/relationships/${type}" Target="${target}"/>`
  const part = (name: string, type: string) =>
    `<Override PartName="/xl/${name}.xml" ContentType="${sheetType}${type}+xml"/>`
  return new Blob(
    zip([
      [
        '[Content_Types].xml',
        `${header}<Types xmlns="${packages}/content-types">` +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          part('workbook', 'sheet.main') +
          part('styles', 'styles') +
          numbered
            .map(({ number }) => part('worksheets/sheet' + number, 'worksheet'))
            .join('') +
          '</Types>',
      ],
      [
        '_rels/.rels',
        `${header}<Relationships xmlns="${packages}/relationships">` +
          relation(1, 'officeDocument', 'xl/workbook.xml') +
          '</Relationships>',
      ],
      [
        'xl/workbook.xml',
        `${header}<workbook xmlns="${main}" xmlns:r="${office}/relationships"><sheets>` +
          numbered
            .map(
              ({ sheet, number }) =>
                `<sheet name="${escape(sheet.name)}" sheetId="${number}" r:id="rId${number}"/>`,
            )
            .join('') +
          '</sheets></workbook>',
      ],
      [
        'xl/_rels/workbook.xml.rels',
        `${header}<Relationships xmlns="${packages}/relationships">` +
          numbered
            .map(({ number }) =>
              relation(number, 'worksheet', `worksheets/sheet${number}.xml`),
            )
            .join('') +
          relation(sheets.length + 1, 'styles', 'styles.xml') +
          '</Relationships>',
      ],
      ['xl/styles.xml', styleSheet],
      ...numbered.map(({ sheet, number }): [string, string] => [
        `xl/worksheets/sheet${number}.xml`,
        sheetXml(sheet),
      ]),
    ]),
    { type: sheetType + 'sheet' },
  )
}
