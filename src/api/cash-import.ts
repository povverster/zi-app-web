import { ApiError } from './client'
import { amount, invalid, list, optional, record, text } from './ledger-values'
import { kinds } from './performance'
import { tradingError } from './trading'

function count(v: unknown) {
  return Number.isInteger(v) && (v as number) >= 0 ? (v as number) : invalid()
}
function time(v: unknown) {
  return Number.isNaN(Date.parse(text(v))) ? invalid() : text(v)
}
function flag(v: unknown) {
  return typeof v === 'boolean' ? v : invalid()
}
function movement(v: unknown) {
  const r = record(v)
  return {
    kind: kinds.find((kind) => kind === r.kind) ?? invalid(),
    symbol: optional(r.symbol),
    effectiveAtUtc: time(r.effectiveAtUtc),
    amountUsd: amount(r.amountUsd),
    deductedUsd: amount(r.deductedUsd),
    brokerOperationIds: optional(r.brokerOperationIds),
  }
}
export type ImportedMovement = ReturnType<typeof movement>

function change(v: unknown) {
  const r = record(v)
  return { current: movement(r.current), file: movement(r.file) }
}
export type MovementChange = ReturnType<typeof change>

function balance(v: unknown) {
  if (v === null) return null
  const r = record(v)
  return {
    openingAtUtc: time(r.openingAtUtc),
    openingUsd: amount(r.openingUsd),
    cashUsd: amount(r.cashUsd),
    negativeOn: r.negativeOn === null ? null : time(r.negativeOn),
  }
}
export type CashBalance = NonNullable<ReturnType<typeof balance>>

export const totalKeys = [
  'deposits',
  'depositFees',
  'dividends',
  'withheldTax',
  'otherFees',
] as const

export function readCashPreview(v: unknown) {
  const r = record(v)
  const totals = record(r.totals)
  return {
    version: text(r.version),
    lastOperationAtUtc:
      r.lastOperationAtUtc === null ? null : time(r.lastOperationAtUtc),
    knownThroughUtc:
      r.knownThroughUtc === null ? null : time(r.knownThroughUtc),
    missingAssets: list(r.missingAssets, text),
    unsupportedTickers: list(r.unsupportedTickers, text),
    unsupportedOperations: list(r.unsupportedOperations, text),
    totals: totalKeys.map((key) => [key, amount(totals[key])] as const),
    unconvertedEur: amount(r.unconvertedEur),
    beforeOpening: count(r.beforeOpening),
    added: list(r.added, movement),
    updated: list(r.updated, change),
    unchanged: count(r.unchanged),
    notInFile: list(r.notInFile, movement),
    balance: balance(r.balance),
    balanceAfterReplacement: balance(r.balanceAfterReplacement),
    canImport: flag(r.canImport),
    canReplace: flag(r.canReplace),
  }
}
export type CashPreview = ReturnType<typeof readCashPreview>

export function readCashImport(v: unknown) {
  const r = record(v)
  return {
    added: count(r.added),
    updated: count(r.updated),
    deleted: count(r.deleted),
    cashUsd: amount(r.cashUsd),
  }
}
export type CashImportResult = ReturnType<typeof readCashImport>

export function cashImportError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 413) return 'ai.tooLarge'
    switch (error.code) {
      case 'UnsupportedFile':
        return 'ci.unsupportedFile'
      case 'InvalidRow':
        return 'ci.invalidRow'
      case 'UnsupportedTradesFile':
        return 'ci.unsupportedTradesFile'
      case 'InvalidTradesRow':
        return 'ci.invalidTradesRow'
      case 'UnfundedConversion':
        return 'ci.unfunded'
      case 'NoOperations':
        return 'ci.noOperations'
      case 'NotReady':
      case 'Changed':
        return 'ci.changed'
      case 'Archived':
      case 'InvalidCsrfToken':
        return tradingError(error)
    }
    if ([401, 403, 404].includes(error.status)) return tradingError(error)
  }
  return 'ci.failed'
}
