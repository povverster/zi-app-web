import { ApiError } from './client'
import { id, invalid, record, text } from './ledger-values'
import { pageOf, tradingError } from './trading'
import { pageSize } from './portfolios'

export function settingsPath(year: number, page: number) {
  return (
    '/api/tax-settings/' +
    year +
    '/history?page=' +
    page +
    '&pageSize=' +
    pageSize
  )
}

export const rateFields = [
  'investmentIncomePercent',
  'militaryPercent',
  'dividendIncomePercent',
] as const
export type RateField = (typeof rateFields)[number]
export type Rates = Record<RateField, string>
export function validPercent(value: string) {
  if (!/^\d{1,16}(?:\.\d{1,4})?$/.test(value)) return false
  const [whole, fraction = ''] = value.split('.')
  return (
    BigInt(whole!) < 100n ||
    (BigInt(whole!) === 100n && !/[1-9]/.test(fraction))
  )
}
function percent(v: unknown) {
  return typeof v === 'string' && validPercent(v) ? v : invalid()
}
function year(v: unknown) {
  return typeof v === 'number' && Number.isInteger(v) && v >= 2000 && v <= 9998
    ? v
    : invalid()
}
export function readSettings(raw: unknown) {
  const r = record(raw)
  return {
    id: id(r.id),
    taxYear: year(r.taxYear),
    createdAtUtc: text(r.createdAtUtc),
    investmentIncomePercent: percent(r.investmentIncomePercent),
    militaryPercent: percent(r.militaryPercent),
    dividendIncomePercent: percent(r.dividendIncomePercent),
  }
}
export type Settings = ReturnType<typeof readSettings>
export const settingsPage = pageOf(readSettings)
export function taxError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) return 'tx.unavailable'
    if (error.code === 'InvalidInput') return 'tx.InvalidInput'
  }
  return tradingError(error)
}
