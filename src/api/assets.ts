import { tradingError } from './trading'

// The usual US exchanges. A list prevents spelling the same exchange in two ways.
export const exchangeCodes = [
  'NASDAQ',
  'NYSE',
  'ARCA',
  'AMEX',
  'BATS',
  'IEX',
  'OTC',
]
// The API applies the same rules and has the final say. These explain a mistake before sending.
export const symbolPattern = '\\s*[A-Za-z0-9]+(?:[.\\-][A-Za-z0-9]+)*\\s*'
const nameCharacters = '[\\s!-~\\u00AE\\u00C0-\\u024F\\u2013\\u2019\\u2122]*'
export const namePattern = nameCharacters + '[A-Za-z]' + nameCharacters

export function isIsin(value: string) {
  const isin = value.trim().toUpperCase()
  if (!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(isin)) return false
  // Letters count as two digits, A = 10 to Z = 35. Then every second digit from the right is doubled.
  const digits = [...isin].map((item) => parseInt(item, 36)).join('')
  const sum = [...digits].reverse().reduce((total, item, index) => {
    const weighted = Number(item) * (index % 2 ? 2 : 1)
    return total + (weighted > 9 ? weighted - 9 : weighted)
  }, 0)
  return sum % 10 === 0
}
/** Reads the fields that AssetFields renders with the same suffix. */
export function readAssetForm(data: FormData, suffix = '') {
  const value = (key: string) => String(data.get(key + suffix) ?? '').trim()
  return {
    symbol: value('symbol'),
    exchangeCode: value('exchange'),
    name: value('name'),
    type: value('type'),
    isin: value('isin') || null,
  }
}
const assetMessages: Record<string, string | undefined> = {
  'tr.duplicate': 'tr.assetDuplicate',
  'tr.invalid': 'tr.assetInvalid',
  'tr.failed': 'tr.assetFailed',
}
export function assetError(error: unknown) {
  const key = tradingError(error)
  return assetMessages[key] ?? key
}
