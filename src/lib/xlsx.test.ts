import { expect, it } from 'vitest'
import { bytesOf, readWorkbook, unzip } from '../test/read-workbook'
import { createWorkbook, type Cell } from './xlsx'

const bytes = (rows: Cell[][], name = 'Sheet') =>
  bytesOf(
    createWorkbook([
      { name, widths: [10, 20], rows, frozen: 1 },
      { name: 'Empty', widths: [10], rows: [] },
    ]),
  )

it('writes text, exact numbers and dates', async () => {
  const file = await bytes(
    [
      [
        { value: 'Назва <b> & "x"', style: 'head' },
        null,
        { value: '-1234567.0000000012', style: 'money' },
      ],
      [{ value: '2025-03-01', style: 'date' }],
    ],
    'Q&A',
  )
  expect(readWorkbook(file)).toEqual({
    'Q&A': [
      { A: 'Назва <b> & "x"', C: Number('-1234567.0000000012') },
      // The same day number as in Excel.
      { A: 45717 },
    ],
    Empty: [],
  })
  const sheet = unzip(file).get('xl/worksheets/sheet1.xml')!
  expect(sheet).toContain('<v>-1234567.0000000012</v>')
  expect(sheet).toContain('state="frozen"')
})

it('never writes a formula and removes characters Excel cannot read', async () => {
  const file = await bytes([
    [{ value: '=HYPERLINK("x")\u0000\u001f', style: 'text' }],
  ])
  const sheet = unzip(file).get('xl/worksheets/sheet1.xml')!
  expect(sheet).toContain('t="inlineStr"')
  expect(sheet).not.toContain('<f>')
  expect(readWorkbook(file)['Sheet']).toEqual([{ A: '=HYPERLINK("x")  ' }])
})

it.each(['', '1,5', '1e3', 'NaN', '=1+1', '<v>'])(
  'refuses "%s" as a number',
  (value) => {
    expect(() =>
      createWorkbook([
        { name: 'Sheet', widths: [], rows: [[{ value, style: 'money' }]] },
      ]),
    ).toThrow('Not a number')
  },
)

it('lists every part that Excel needs', async () => {
  const files = unzip(await bytes([]))
  expect([...files.keys()]).toEqual([
    '[Content_Types].xml',
    '_rels/.rels',
    'xl/workbook.xml',
    'xl/_rels/workbook.xml.rels',
    'xl/styles.xml',
    'xl/worksheets/sheet1.xml',
    'xl/worksheets/sheet2.xml',
  ])
  for (const name of files.keys())
    if (name.startsWith('xl/') && !name.includes('_rels'))
      expect(files.get('[Content_Types].xml')).toContain(`"/${name}"`)
  const formats = files.get('xl/styles.xml')!
  const list = /<cellXfs count="(\d+)">(.*)<\/cellXfs>/.exec(formats)!
  expect(list[2]!.match(/<xf /g)).toHaveLength(Number(list[1]))
})
