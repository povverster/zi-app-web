import { crc32 } from 'node:zlib'

export const bytesOf = async (file: Blob) =>
  new Uint8Array(await file.arrayBuffer())
/** Reads an uncompressed Excel file the way Excel does: from the list of files at its end. */
export function unzip(file: Uint8Array) {
  const data = Buffer.from(file)
  const end = data.length - 22
  if (data.readUInt32LE(end) !== 0x06054b50) throw new Error('No directory')
  const files = new Map<string, string>()
  let at = data.readUInt32LE(end + 16)
  if (at + data.readUInt32LE(end + 12) !== end) throw new Error('Wrong size')
  for (let left = data.readUInt16LE(end + 10); left > 0; left--) {
    if (data.readUInt32LE(at) !== 0x02014b50) throw new Error('Wrong entry')
    const size = data.readUInt32LE(at + 24)
    const nameLength = data.readUInt16LE(at + 28)
    const local = data.readUInt32LE(at + 42)
    const name = data.toString('utf8', at + 46, at + 46 + nameLength)
    // Both headers must describe the same content.
    if (
      data.readUInt32LE(local) !== 0x04034b50 ||
      data.compare(data, at + 6, at + 30, local + 4, local + 28) !== 0
    )
      throw new Error('Wrong header of ' + name)
    const start = local + 30 + nameLength
    const content = data.subarray(start, start + size)
    if (crc32(content) !== data.readUInt32LE(at + 16))
      throw new Error('Wrong checksum of ' + name)
    files.set(name, content.toString('utf8'))
    at += 46 + nameLength
  }
  return files
}
/** The shown text or the number of every cell, by sheet name. Empty cells are left out. */
export function readWorkbook(file: Uint8Array) {
  const files = unzip(file)
  const unescape = (text: string) =>
    text
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
  return Object.fromEntries(
    [...files.get('xl/workbook.xml')!.matchAll(/<sheet name="([^"]*)"/g)].map(
      ([, name], i) => [
        unescape(name!),
        [
          ...files
            .get(`xl/worksheets/sheet${i + 1}.xml`)!
            .matchAll(/<row r="\d+">(.*?)<\/row>/g),
        ].map(([, row]) =>
          Object.fromEntries(
            [
              ...row!.matchAll(
                /<c r="([A-Z])\d+"[^>]*>(?:<v>([^<]*)<\/v>|<is><t[^>]*>([^<]*)<\/t><\/is>)<\/c>/g,
              ),
            ].map(([, column, number, text]) => [
              column,
              number === undefined ? unescape(text!) : Number(number),
            ]),
          ),
        ),
      ],
    ),
  )
}
