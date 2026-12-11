import { ApiError } from './client'
import { amount, id, invalid, optionalId, record, text } from './ledger-values'
import { readDraft, reportError } from './reports'
import { pageOf } from './trading'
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
function header(raw: unknown) {
  const r = record(raw)
  if (r.status !== 'UserConfigured' || r.isTaxReady !== false) invalid()
  return {
    id: id(r.id),
    taxYear: year(r.taxYear),
    createdAtUtc: text(r.createdAtUtc),
  }
}
export const configuredPage = pageOf((raw) => {
  const r = record(raw)
  return {
    ...header(r),
    sourceReportId: id(r.sourceReportId),
    settingsId: id(r.settingsId),
  }
})
export const taxFields = [
  'netProfitUah',
  'lossUah',
  'taxBaseUah',
  'investmentTaxUah',
  'militaryTaxUah',
  'totalTaxUah',
] as const
function money(v: unknown) {
  return typeof v === 'string' && /^\d+\.\d{2}$/.test(v) ? v : invalid()
}
export function readConfigured(raw: unknown) {
  const r = record(raw),
    h = header(r),
    a = record(r.amounts),
    source = readDraft(r.sourceReport),
    settings = readSettings(r.settings)
  if (
    r.schemaVersion !== 'ziapp-configured-tax-report-v1' ||
    r.incomeScope !== 'PortfolioStockEtfSalesOnly' ||
    r.dividendStatus !== 'NotIncluded' ||
    source.portfolioId !== r.portfolioId ||
    source.taxYear !== h.taxYear ||
    settings.taxYear !== h.taxYear ||
    source.totals.profitUah !== a.netProfitUah
  )
    invalid()
  return {
    ...h,
    portfolioId: source.portfolioId,
    sourceId: source.id,
    portfolioName: source.name,
    settings,
    calculation: text(r.calculationVersion),
    rounding: text(r.roundingPolicyVersion),
    sourceDigest: text(r.sourceSnapshotSha256),
    amounts: {
      netProfitUah: amount(a.netProfitUah),
      lossUah: amount(a.lossUah),
      taxBaseUah: amount(a.taxBaseUah),
      investmentTaxUah: money(a.investmentTaxUah),
      militaryTaxUah: money(a.militaryTaxUah),
      totalTaxUah: money(a.totalTaxUah),
    },
  }
}
export type ConfiguredReport = ReturnType<typeof readConfigured>
export function configuredStatus(raw: unknown) {
  const r = record(raw),
    source = r.sourceStatus
  if (
    r.isTaxReady !== false ||
    typeof r.usesLatestSettings !== 'boolean' ||
    (source !== 'Current' &&
      source !== 'InputsChanged' &&
      source !== 'CurrentInputsInvalid' &&
      source !== 'SourceUnavailable')
  )
    invalid()
  if (
    r.matchesCurrentSourceInputs !==
    (source === 'Current' ? true : source === 'InputsChanged' ? false : null)
  )
    invalid()
  return {
    id: id(r.id),
    usesLatest: r.usesLatestSettings,
    latestId: optionalId(r.latestSettingsId),
    source,
  }
}
export function taxError(error: unknown) {
  if (error instanceof ApiError && error.status === 404) return 'tx.unavailable'
  if (
    error instanceof ApiError &&
    error.code &&
    [
      'YearMismatch',
      'ArithmeticNotRepresentable',
      'InvalidSource',
      'InvalidInput',
    ].includes(error.code)
  )
    return 'tx.' + error.code
  return reportError(error)
}
