import { ApiError } from './client'
import {
  amount,
  amounts,
  day,
  id,
  invalid,
  list,
  optional,
  record,
  text,
  year,
} from './ledger-values'
import type { Period } from './periods'
import { tradingError } from './trading'

export const yearPeriod = (year: number): Period => ({
  from: year + '-01-01',
  to: year + '-12-31',
})
export const quarterPeriod = (year: number, quarter: number): Period => ({
  from: year + ['-01-01', '-04-01', '-07-01', '-10-01'][quarter - 1]!,
  to: year + ['-03-31', '-06-30', '-09-30', '-12-31'][quarter - 1]!,
})
export function lastFinishedQuarter(today: Date) {
  const year = today.getUTCFullYear()
  const quarter = Math.floor(today.getUTCMonth() / 3)
  return quarter ? { year, quarter } : { year: year - 1, quarter: 4 }
}
/** The year when the period is exactly one calendar year. */
export const onlyYear = ({ from, to }: Period) =>
  from.slice(4) === '-01-01' && to === from.slice(0, 4) + '-12-31'
    ? from.slice(0, 4)
    : null
export const taxYearsPath = '/api/tax-report/years'
export const readTaxYears = (v: unknown) => list(v, year)
export const taxReportPath = ({ from, to }: Period, portfolioId?: string) =>
  '/api/tax-report?from=' +
  from +
  '&to=' +
  to +
  (portfolioId ? '&portfolioId=' + portfolioId : '')

const sales = (v: unknown) =>
  amounts(record(v), [
    'costUsd',
    'costUah',
    'proceedsUsd',
    'proceedsUah',
    'feesUsd',
    'feesUah',
    'profitUsd',
    'profitUah',
  ])
export type SaleAmounts = ReturnType<typeof sales>
const dividends = (v: unknown) =>
  amounts(record(v), ['beforeTaxUsd', 'beforeTaxUah', 'withheldUsd'])

function tax(v: unknown) {
  return amounts(record(v), [
    'incomeUah',
    'taxableUah',
    'taxUah',
    'militaryUah',
    'totalUah',
  ])
}
function taxYear(v: unknown) {
  const r = record(v)
  const loss = (value: unknown) => (value === null ? null : amount(value))
  return {
    year: year(r.year),
    ...amounts(r, [
      'investmentIncomePercent',
      'dividendIncomePercent',
      'militaryPercent',
      'totalUah',
    ]),
    sales: tax(r.sales),
    // Null when the period covers only a part of the year.
    earlierLossUah: loss(r.earlierLossUah),
    nextYearsLossUah: loss(r.nextYearsLossUah),
    dividends: tax(r.dividends),
  }
}
export type TaxYear = ReturnType<typeof taxYear>
const assetAmounts = (v: unknown) =>
  amounts(record(v), ['proceedsUah', 'costUah', 'profitUah'])
function assetYear(v: unknown) {
  const r = record(v)
  return {
    year: year(r.year),
    assets: list(r.assets, (v) => {
      const asset = record(v)
      return {
        symbol: text(asset.symbol),
        name: text(asset.name),
        amounts: assetAmounts(asset.amounts),
      }
    }),
    total: assetAmounts(r.total),
  }
}
export type TaxAssetYear = ReturnType<typeof assetYear>
function dividendYear(v: unknown) {
  const r = record(v)
  return {
    year: year(r.year),
    assets: list(r.assets, (v) => {
      const asset = record(v)
      return {
        // Null for dividends entered by hand without an asset.
        symbol: optional(asset.symbol),
        name: optional(asset.name),
        amounts: dividends(asset.amounts),
      }
    }),
    total: dividends(r.total),
  }
}
export type TaxDividendYear = ReturnType<typeof dividendYear>
function sale(v: unknown) {
  const r = record(v)
  return {
    saleTradeId: id(r.saleTradeId),
    purchaseTradeId: id(r.purchaseTradeId),
    symbol: text(r.symbol),
    name: text(r.name),
    soldOn: day(r.soldOn),
    saleRate: amount(r.saleRate),
    boughtOn: day(r.boughtOn),
    purchaseRate: amount(r.purchaseRate),
    quantity: amount(r.quantity),
    amounts: sales(r.amounts),
  }
}
export type TaxSale = ReturnType<typeof sale>
function dividend(v: unknown) {
  const r = record(v)
  return {
    date: day(r.date),
    symbol: optional(r.symbol),
    name: optional(r.name),
    // Null only for a tax refund, which has nothing before tax.
    rateToUah: r.rateToUah === null ? null : amount(r.rateToUah),
    ...dividends(r),
  }
}
export type TaxDividend = ReturnType<typeof dividend>
function flag(v: unknown) {
  return typeof v === 'boolean' ? v : invalid()
}
function portfolio(v: unknown) {
  const r = record(v)
  return {
    id: id(r.id),
    name: text(r.name),
    isArchived: flag(r.isArchived),
    dividendsFrom: r.dividendsFrom === null ? null : day(r.dividendsFrom),
    dividendsThrough:
      r.dividendsThrough === null ? null : day(r.dividendsThrough),
    sales: sales(r.sales),
    dividends: dividends(r.dividends),
    saleRows: list(r.saleRows, sale),
    dividendRows: list(r.dividendRows, dividend),
  }
}
export type TaxPortfolio = ReturnType<typeof portfolio>
function report(v: unknown) {
  const r = record(v)
  return {
    from: day(r.from),
    to: day(r.to),
    generatedAtUtc: text(r.generatedAtUtc),
    sales: sales(r.sales),
    dividends: dividends(r.dividends),
    years: list(r.years, taxYear),
    assetSales: list(r.assetSales, assetYear),
    assetDividends: list(r.assetDividends, dividendYear),
    totalTaxUah: amount(r.totalTaxUah),
    portfolios: list(r.portfolios, portfolio),
  }
}
export type TaxReport = ReturnType<typeof report>
function missing(v: unknown) {
  const r = record(v)
  const count = (value: unknown) =>
    Number.isInteger(value) && (value as number) >= 0
      ? (value as number)
      : invalid()
  return {
    portfolioId: id(r.portfolioId),
    portfolioName: text(r.portfolioName),
    isArchived: flag(r.isArchived),
    trades: count(r.trades),
    dividends: count(r.dividends),
  }
}
export type MissingReportRates = ReturnType<typeof missing>

export function readTaxReport(v: unknown) {
  const r = record(v)
  const result = {
    report: r.report === null ? null : report(r.report),
    missingRates: list(r.missingRates, missing),
    yearsWithoutTaxRates: list(r.yearsWithoutTaxRates, year),
  }
  // A report comes only when nothing is missing.
  const complete =
    !result.missingRates.length && !result.yearsWithoutTaxRates.length
  if (complete !== (result.report !== null)) invalid()
  return result
}
export type TaxReportResult = ReturnType<typeof readTaxReport>

export function taxReportError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'InvalidInput') return 'rp.dateError'
    if (error.code === 'InvalidLedger' || error.code === 'TooLarge')
      return 'rp.' + error.code
  }
  return tradingError(error)
}
