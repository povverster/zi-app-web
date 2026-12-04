import { ApiError, getApiJson } from './client'
import { isPortfolioId, pageSize } from './portfolios'

export type Instrument = {
  id: string
  symbol: string
  exchangeCode: string
  name: string
  type: 'Stock' | 'Etf'
  currencyCode: string
  isin: string | null
}
export type TradeInput = {
  instrumentId: string
  side: 'Buy' | 'Sell'
  executedAt: string
  quantity: string
  unitPriceUsd: string
  feeUsd: string
  brokerTransactionId: string | null
}
type RateStatus = 'Pending' | 'LinkedUnverified' | 'Resolved'
export type Trade = Omit<TradeInput, 'executedAt'> & {
  id: string
  portfolioId: string
  executedAtOriginal: string | null
  executedAtUtc: string
  fifoOrderId: string
  isSuperseded: boolean
  rateStatus: RateStatus
}
export type Correction = {
  id: string
  originalTradeId: string
  replacementTradeId: string
  actorAccountId: string
  createdAtUtc: string
  reason: string
}
type Rate = {
  effectiveDate: string
  rateToUah: string
  source: string
  retrievedAtUtc: string
  calculationDate: string | null
  sourceUrl: string | null
  attributionUrl: string | null
  responseSha256: string | null
}
export type TradeRate = {
  tradeId: string
  status: RateStatus
  selectedDate: string | null
  policyVersion: string | null
  resolvedByAccountId: string | null
  resolvedAtUtc: string | null
  rate: Rate | null
}
export type Page<T> = {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
}

export const validAmount = (value: string, allowZero = false) =>
  /^\d{1,16}(?:\.\d{1,12})?$/.test(value) && (allowZero || /[1-9]/.test(value))
export const brokerInstant =
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/
const guid = (v: unknown) => typeof v === 'string' && isPortfolioId(v)
const text = (v: unknown) => typeof v === 'string'
const optionalText = (v: unknown) => v === null || text(v)
const status = (v: unknown) =>
  v === 'Pending' || v === 'LinkedUnverified' || v === 'Resolved'
function invalid(): never {
  throw new Error('Invalid trading response')
}
export function readInstrument(raw: unknown): Instrument {
  const r = raw as Instrument | null
  if (
    !r ||
    !guid(r.id) ||
    !text(r.symbol) ||
    !text(r.name) ||
    !text(r.exchangeCode) ||
    r.currencyCode !== 'USD' ||
    !['Stock', 'Etf'].includes(r.type) ||
    !optionalText(r.isin)
  )
    invalid()
  return r
}
export function readTrade(raw: unknown): Trade {
  const r = raw as Trade | null
  if (
    !r ||
    !guid(r.id) ||
    !guid(r.portfolioId) ||
    !guid(r.instrumentId) ||
    !guid(r.fifoOrderId) ||
    !['Buy', 'Sell'].includes(r.side) ||
    typeof r.isSuperseded !== 'boolean' ||
    !text(r.executedAtUtc) ||
    !optionalText(r.executedAtOriginal) ||
    !optionalText(r.brokerTransactionId) ||
    !status(r.rateStatus) ||
    ![r.quantity, r.unitPriceUsd, r.feeUsd].every(
      (v, i) => typeof v === 'string' && validAmount(v, i === 2),
    )
  )
    invalid()
  return r
}
export function readCorrection(raw: unknown): Correction {
  const r = raw as Correction | null
  if (
    !r ||
    ![r.id, r.originalTradeId, r.replacementTradeId, r.actorAccountId].every(
      guid,
    ) ||
    !text(r.createdAtUtc) ||
    !text(r.reason)
  )
    invalid()
  return r
}
export function readRate(raw: unknown): TradeRate {
  const r = raw as TradeRate | null
  if (
    !r ||
    !guid(r.tradeId) ||
    !status(r.status) ||
    ![
      r.selectedDate,
      r.policyVersion,
      r.resolvedAtUtc,
      r.resolvedByAccountId,
    ].every(optionalText)
  )
    invalid()
  const rate = r.rate
  if (
    rate === null
      ? r.status !== 'Pending'
      : !rate ||
        r.status === 'Pending' ||
        !text(rate.rateToUah) ||
        !validAmount(rate.rateToUah) ||
        ![rate.source, rate.effectiveDate, rate.retrievedAtUtc].every(text) ||
        ![
          rate.calculationDate,
          rate.sourceUrl,
          rate.attributionUrl,
          rate.responseSha256,
        ].every(optionalText)
  )
    invalid()
  return r
}
export function pageOf<T>(parse: (raw: unknown) => T) {
  return (raw: unknown): Page<T> => {
    const r = raw as Page<unknown> | null
    if (
      !r ||
      !Array.isArray(r.items) ||
      !Number.isSafeInteger(r.page) ||
      r.page < 1 ||
      r.pageSize !== pageSize ||
      !Number.isSafeInteger(r.totalCount) ||
      r.totalCount < 0
    )
      invalid()
    return { ...r, items: r.items.map(parse) }
  }
}
export const instrumentPage = pageOf(readInstrument)
const tradePage = pageOf(readTrade)
// Share each symbol lookup within this page only. All requests use its abort signal.
export async function tradeHistory(raw: unknown, signal: AbortSignal) {
  const page = tradePage(raw)
  const ids = [...new Set(page.items.map((row) => row.instrumentId))]
  const instruments = new Map(
    await Promise.all(
      ids.map(
        async (id) =>
          [
            id,
            readInstrument(await getApiJson('/api/instruments/' + id, signal)),
          ] as const,
      ),
    ),
  )
  return {
    ...page,
    items: page.items.map((row) => ({
      ...row,
      instrument: instruments.get(row.instrumentId)!,
    })),
  }
}
export function displayDecimal(value: string, language: string | undefined) {
  return language === 'uk' || language === 'ru'
    ? value.replace('.', ',')
    : value
}
export function inputDecimal(value: string, language: string | undefined) {
  return language === 'uk' || language === 'ru'
    ? value.replace(',', '.')
    : value
}
export const correctionPage = pageOf(readCorrection)
export function tradingError(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'InvalidCsrfToken':
        return 'auth.csrfError'
      case 'InvalidInput':
      case 'UnsupportedCurrency':
        return 'tr.invalid'
      case 'Duplicate':
        return 'tr.duplicate'
      case 'Archived':
        return 'tr.archived'
      case 'Oversold':
        return 'tr.oversold'
      case 'AlreadyCorrected':
      case 'Superseded':
        return 'tr.corrected'
      case 'RateMissing':
        return 'tr.rateMissing'
      case 'LegacyRateLocked':
        return 'tr.locked'
      case 'InvalidOriginalTimestamp':
      case 'InvalidDate':
        return 'tr.rateDate'
      case 'RateConflict':
        return 'tr.rateConflict'
      case 'InvalidResponse':
      case 'UpstreamUnavailable':
        return 'tr.upstream'
    }
    if (error.status === 401) return 'auth.expired'
    if (error.status === 403) return 'auth.forbiddenBody'
    if (error.status === 404) return 'tr.missing'
    if (error.status === 400) return 'tr.invalid'
  }
  return 'tr.failed'
}
export function nbuLink(raw: string | null) {
  if (!raw) return undefined
  try {
    const u = new URL(raw)
    return u.origin === 'https://bank.gov.ua' && !u.username && !u.password
      ? u.href
      : undefined
  } catch {
    return undefined
  }
}
