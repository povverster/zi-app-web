import { ApiError } from './client'
import {
  invalid,
  record,
  text,
  id,
  optional,
  optionalId,
  amount,
  list,
  amounts,
} from './ledger-values'
import { pageOf, readInstrument, tradingError, validAmount } from './trading'

const costs = [
  'purchaseCostUsd',
  'purchaseCostUah',
  'purchaseFeeUsd',
  'purchaseFeeUah',
] as const
function openLot(v: unknown) {
  const r = record(v)
  return {
    purchaseTradeId: id(r.purchaseTradeId),
    exchangeRateId: id(r.exchangeRateId),
    quantity: amount(r.quantity),
    ...amounts(r, costs),
  }
}
export function match(v: unknown) {
  const r = record(v)
  return {
    purchaseTradeId: id(r.purchaseTradeId),
    saleTradeId: id(r.saleTradeId),
    purchaseRateId: id(r.purchaseRateId),
    saleRateId: id(r.saleRateId),
    quantity: amount(r.quantity),
    ...amounts(r, [
      ...costs,
      'saleProceedsUsd',
      'saleProceedsUah',
      'saleFeeUsd',
      'saleFeeUah',
      'profitUsd',
      'profitUah',
    ] as const),
  }
}
export function totals(v: unknown) {
  return amounts(record(v), [
    'grossDifferenceUsd',
    'grossDifferenceUah',
    'expensesUsd',
    'expensesUah',
    'profitUsd',
    'profitUah',
  ] as const)
}
export function blocker(v: unknown) {
  const r = record(v)
  if (r.status !== 'Pending' && r.status !== 'LinkedUnverified') invalid()
  return { tradeId: id(r.tradeId), status: r.status }
}
function positionTrade(v: unknown) {
  const r = record(v)
  if (r.side !== 'Buy' && r.side !== 'Sell') invalid()
  return {
    id: id(r.id),
    side: r.side,
    executedAtUtc: text(r.executedAtUtc),
    executedAtOriginal: optional(r.executedAtOriginal),
    rateToUah: r.rateToUah === null ? null : amount(r.rateToUah),
  }
}
export type PositionTrade = ReturnType<typeof positionTrade>
function positionSplit(v: unknown) {
  const r = record(v)
  return {
    id: id(r.id),
    effectiveAtUtc: text(r.effectiveAtUtc),
    effectiveAtOriginal: optional(r.effectiveAtOriginal),
    numerator: amount(r.numerator),
    denominator: amount(r.denominator),
  }
}
function position(v: unknown) {
  const r = record(v)
  const trades = new Map(list(r.trades, positionTrade).map((x) => [x.id, x]))
  const trade = (tradeId: string) => trades.get(tradeId) ?? invalid()
  const common = {
    instrument: readInstrument(r.instrument),
    quantity: amount(r.quantity),
    splits: list(r.splits, positionSplit),
    rateBlockers: list(r.rateBlockers, blocker).map((b) => ({
      ...b,
      trade: trade(b.tradeId),
    })),
  }
  if (r.status === 'PendingRates') {
    if (
      !common.rateBlockers.length ||
      r.realizedTotals !== null ||
      r.openLots !== null ||
      r.realizedMatches !== null
    )
      invalid()
    return {
      ...common,
      status: 'PendingRates' as const,
      openLots: null,
      realizedMatches: null,
      realizedTotals: null,
    }
  }
  if (r.status !== 'Complete' || common.rateBlockers.length) invalid()
  return {
    ...common,
    status: 'Complete' as const,
    openLots: list(r.openLots, openLot).map((lot) => ({
      ...lot,
      purchase: trade(lot.purchaseTradeId),
    })),
    realizedMatches: list(r.realizedMatches, match).map((m) => ({
      ...m,
      purchase: trade(m.purchaseTradeId),
      sale: trade(m.saleTradeId),
    })),
    realizedTotals: totals(r.realizedTotals),
  }
}
export function readHoldings(v: unknown) {
  const r = record(v),
    positions = list(r.positions, position)
  if (
    r.isTaxReady !== false ||
    r.isComplete !== positions.every((p) => p.status === 'Complete') ||
    (!r.isComplete && r.realizedTotals !== null)
  )
    invalid()
  return {
    portfolioId: id(r.portfolioId),
    asOfUtc: text(r.asOfUtc),
    calculationVersion: text(r.calculationVersion),
    positions,
    realizedTotals: r.isComplete ? totals(r.realizedTotals) : null,
  }
}
export type Position = ReturnType<typeof position>
export type CompletePosition = Extract<Position, { status: 'Complete' }>
export type GainTotals = ReturnType<typeof totals>
export function readSplit(v: unknown) {
  const r = record(v)
  const numerator = text(r.numerator),
    denominator = text(r.denominator)
  if (
    typeof r.isSuperseded !== 'boolean' ||
    !validAmount(numerator) ||
    !validAmount(denominator)
  )
    invalid()
  return {
    id: id(r.id),
    instrumentId: id(r.instrumentId),
    fifoOrderId: id(r.fifoOrderId),
    effectiveAtUtc: text(r.effectiveAtUtc),
    effectiveAtOriginal: optional(r.effectiveAtOriginal),
    numerator,
    denominator,
    sourceReference: optional(r.sourceReference),
    recordedByAccountId: optionalId(r.recordedByAccountId),
    recordedAtUtc: optional(r.recordedAtUtc),
    previousSplitId: optionalId(r.previousSplitId),
    correctionReason: optional(r.correctionReason),
    isSuperseded: r.isSuperseded,
  }
}
export type Split = ReturnType<typeof readSplit>
// Compare validated decimal strings at their common storage scale without rounding.
function scaledUnits(value: string) {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole + fraction.padEnd(12, '0'))
}
export function validRatio(numerator: string, denominator: string) {
  return (
    validAmount(numerator) &&
    validAmount(denominator) &&
    scaledUnits(numerator) !== scaledUnits(denominator)
  )
}
export const splitPage = pageOf(readSplit)
export function ledgerError(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'Duplicate':
        return 'hs.duplicate'
      case 'AlreadyCorrected':
        return 'hs.alreadyCorrected'
      case 'InvalidLedger':
        return 'hs.invalidLedger'
      case 'InvalidInput':
        return 'hs.invalidInput'
    }
  }
  return tradingError(error)
}
