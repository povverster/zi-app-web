import { ApiError } from './client'
import { blocker, match, readSplit, totals } from './holdings'
import {
  amount,
  id,
  invalid,
  list,
  optional,
  optionalId,
  record,
  text,
} from './ledger-values'
import { pageOf, readInstrument, tradingError } from './trading'

export function year(v: unknown) {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 2000 || v > 9999)
    invalid()
  return v
}
function header(raw: unknown) {
  const r = record(raw)
  if (
    r.isTaxReady !== false ||
    (r.status !== 'Draft' && r.status !== 'LegacySnapshotUnavailable')
  )
    invalid()
  return {
    id: id(r.id),
    portfolioId: id(r.portfolioId),
    taxYear: year(r.taxYear),
    createdAtUtc: text(r.createdAtUtc),
    status: r.status,
    calculationVersion: text(r.calculationVersion),
  }
}
export const reportPage = pageOf(header)
function trade(raw: unknown) {
  const r = record(raw)
  if (r.side !== 'Buy' && r.side !== 'Sell') invalid()
  return {
    id: id(r.id),
    instrumentId: id(r.instrumentId),
    side: r.side,
    brokerDate: text(r.brokerDate),
    executedAtOriginal: optional(r.executedAtOriginal),
    quantity: amount(r.quantity),
    unitPriceUsd: amount(r.unitPriceUsd),
    feeUsd: amount(r.feeUsd),
    exchangeRateId: optionalId(r.exchangeRateId),
  }
}
function rate(raw: unknown) {
  const r = record(raw)
  return {
    id: id(r.id),
    effectiveDate: text(r.effectiveDate),
    rateToUah: amount(r.rateToUah),
    source: text(r.source),
    sourceUrl: optional(r.sourceUrl),
    retrievedAtUtc: text(r.retrievedAtUtc),
    responseSha256: optional(r.responseSha256),
  }
}
export function readDraft(raw: unknown) {
  const r = record(raw),
    h = header(raw),
    inputs = record(r.inputs),
    portfolio = record(inputs.portfolio)
  if (
    h.status !== 'Draft' ||
    r.schemaVersion !== 'ziapp-draft-report-v1' ||
    portfolio.id !== h.portfolioId ||
    portfolio.baseCurrencyCode !== 'USD'
  )
    invalid()
  return {
    ...h,
    name: text(portfolio.name),
    replayThroughUtc: optional(r.replayThroughUtc),
    yearPolicy: text(r.yearPolicyVersion),
    roundingPolicy: text(r.roundingPolicyVersion),
    digest: text(r.inputSha256),
    totals: totals(r.totals),
    instruments: list(inputs.instruments, readInstrument),
    trades: list(inputs.trades, trade),
    rates: list(inputs.rates, rate),
    splits: list(inputs.splits, readSplit),
    matches: list(r.matches, (value) => {
      const row = record(value)
      return { instrumentId: id(row.instrumentId), ...match(row.values) }
    }),
  }
}
export type Draft = ReturnType<typeof readDraft>
export function readComparison(raw: unknown) {
  const r = record(raw)
  if (typeof r.usesCurrentCalculationVersion !== 'boolean') invalid()
  const status = r.status
  if (
    status !== 'Current' &&
    status !== 'InputsChanged' &&
    status !== 'CurrentInputsInvalid'
  )
    invalid()
  if (
    r.matchesCurrentInputs !==
    (status === 'CurrentInputsInvalid' ? null : status === 'Current')
  )
    invalid()
  return {
    reportId: id(r.reportId),
    status,
    currentVersion: r.usesCurrentCalculationVersion,
  }
}
export function rateBlockers(error: unknown) {
  if (
    !(error instanceof ApiError) ||
    error.code !== 'UnresolvedRates' ||
    !Array.isArray(error.rateBlockers)
  )
    return []
  try {
    return error.rateBlockers.map(blocker)
  } catch {
    return []
  }
}
const codes = [
  'InvalidInput',
  'UnsupportedCurrency',
  'InvalidLedger',
  'UnresolvedRates',
  'TooLarge',
  'LegacySnapshotUnavailable',
  'InvalidSnapshot',
]
export function reportError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code && codes.includes(error.code)) return 'rp.' + error.code
    if (error.status === 404) return 'rp.missing'
  }
  return tradingError(error)
}
