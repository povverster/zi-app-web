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
import { brokerInstant, validAmount } from './trading'
import { ApiError } from './client'
import { inZone } from './zone-time'
import { portfolioError } from './portfolios'

function day(v: unknown) {
  const date = text(v)
  if (
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    invalid()
  return date
}
function instant(v: unknown) {
  const s = text(v)
  if (!brokerInstant.test(s) || !Number.isFinite(Date.parse(s))) invalid()
  return s
}
// The API keeps only the moment of these times, so they return in Kyiv time.
const kyiv = (v: unknown) => inZone('Europe/Kyiv', instant(v))
function revision(v: unknown) {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) invalid()
  return v
}
function nullableAmount(v: unknown) {
  return v === null ? null : amount(v)
}
function comparison(v: unknown) {
  if (v === null) return null
  const r = record(v)
  return {
    since: day(r.since),
    portfolioPercent: amount(r.portfolioPercent),
    benchmarkPercent: amount(r.benchmarkPercent),
    spreadPercentagePoints: amount(r.spreadPercentagePoints),
  }
}
export const gaps = [
  'MissingOpeningCash',
  'MissingFlowCoverage',
  'MissingDividendCoverage',
  'NegativeCash',
  'MissingSecurityClose',
  'MissingBenchmarkClose',
  'NoInvestedCapital',
] as const
function point(v: unknown) {
  const r = record(v)
  const date = day(r.date)
  const portfolioSince =
    r.portfolioSince === null ? null : day(r.portfolioSince)
  const common = comparison(r.comparison)
  const portfolioPercent = nullableAmount(r.portfolioPercent)
  if (
    (portfolioSince === null) !== (portfolioPercent === null) ||
    (portfolioSince && portfolioSince > date) ||
    (common &&
      (!portfolioSince || common.since < portfolioSince || common.since > date))
  )
    invalid()
  return {
    date,
    portfolioSince,
    portfolioPercent,
    comparison: common,
    cashUsd: nullableAmount(r.cashUsd),
    valueUsd: nullableAmount(r.valueUsd),
    securitiesUsd: nullableAmount(r.securitiesUsd),
    depositsUsd: nullableAmount(r.depositsUsd),
    withdrawalsUsd: nullableAmount(r.withdrawalsUsd),
    netDividendsUsd: nullableAmount(r.netDividendsUsd),
    dailyPercent: nullableAmount(r.dailyPercent),
    gaps: list(r.gaps, (g) => gaps.find((code) => code === g) ?? invalid()),
  }
}
export type Point = ReturnType<typeof point>
export function readPerformance(v: unknown) {
  const r = record(v)
  if (
    r.method !== 'daily-usd-twr-v1' ||
    r.benchmark !== 'Sp500GrossTotalReturn' ||
    r.source !== 'fixture'
  )
    invalid()
  const from = day(r.from),
    to = day(r.to)
  const sessions = list(r.sessions, point)
  if (
    from > to ||
    sessions.some(
      (p, i) =>
        p.date < from ||
        p.date > to ||
        (i > 0 && sessions[i - 1]!.date >= p.date),
    )
  )
    invalid()
  return {
    portfolioId: id(r.portfolioId),
    from,
    to,
    cashRevision: r.cashRevision === null ? null : revision(r.cashRevision),
    sessions,
  }
}
export const kinds = ['Deposit', 'Withdrawal', 'NetDividend', 'Fee'] as const
export type Movement = {
  kind: (typeof kinds)[number]
  amountUsd: string
  effectiveAt: string
  instrumentId: string | null
  /** A deposit fee or withheld tax that the amount no longer contains. */
  deductedUsd?: string
  /** Set by an import. Such a movement goes back to the API unchanged. */
  brokerOperationIds?: string | null
  symbol?: string | null
}
export type Statement = {
  expectedRevision: number
  openingAt: string
  openingUsd: string
  flowsConfirmedThrough: string
  dividendsConfirmedThrough: string
  movements: Movement[]
}
export function readCash(v: unknown): Statement {
  const r = record(v)
  const expectedRevision = revision(r.revision)
  const movements = list(r.movements, (raw) => {
    const item = record(raw)
    const kind = kinds.find((k) => k === item.kind) ?? invalid()
    const instrumentId = optionalId(item.instrumentId)
    const amountUsd = amount(item.amountUsd)
    const brokerOperationIds = optional(item.brokerOperationIds ?? null)
    if (
      (!brokerOperationIds && !validAmount(amountUsd)) ||
      (instrumentId && kind !== 'NetDividend')
    )
      invalid()
    return {
      kind,
      amountUsd,
      instrumentId,
      effectiveAt: instant(item.effectiveAtOriginal),
      deductedUsd: amount(item.deductedUsd ?? '0'),
      brokerOperationIds,
      symbol: optional(item.symbol ?? null),
    }
  })
  if (
    !expectedRevision &&
    (r.openingUsd !== null ||
      r.openingAtUtc !== null ||
      movements.length ||
      r.flowsConfirmedThroughUtc !== null ||
      r.dividendsConfirmedThroughUtc !== null)
  )
    invalid()
  if (expectedRevision && !validAmount(amount(r.openingUsd), true)) invalid()
  return {
    expectedRevision,
    openingAt: expectedRevision ? kyiv(r.openingAtUtc) : '',
    openingUsd: expectedRevision ? amount(r.openingUsd) : '',
    flowsConfirmedThrough:
      r.flowsConfirmedThroughUtc === null
        ? ''
        : kyiv(r.flowsConfirmedThroughUtc),
    dividendsConfirmedThrough:
      r.dividendsConfirmedThroughUtc === null
        ? ''
        : kyiv(r.dividendsConfirmedThroughUtc),
    movements,
  }
}
export function performanceError(error: unknown) {
  if (error instanceof ApiError && error.status === 409)
    return 'perf.calculation'
  if (error instanceof ApiError && error.status === 400)
    return 'perf.rangeError'
  return portfolioError(error)
}
