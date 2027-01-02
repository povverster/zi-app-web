import { ApiError } from './client'
import { amount, day, list, record } from './ledger-values'
import { readPeriod } from './periods'
import { tradingError } from './trading'

function balance(v: unknown) {
  const r = record(v)
  return {
    date: day(r.date),
    balanceUsd: amount(r.balanceUsd),
    indexLevel: amount(r.indexLevel),
    depositsUsd: amount(r.depositsUsd),
    indexBalanceUsd: amount(r.indexBalanceUsd),
    differenceUsd: amount(r.differenceUsd),
  }
}
export type BalanceRow = ReturnType<typeof balance>

function summary(v: unknown) {
  if (v === null) return null
  const r = record(v)
  const percent = (value: unknown) => (value === null ? null : amount(value))
  return {
    // The days of the two records, which can be a little outside the chosen period.
    ...readPeriod(r),
    startUsd: amount(r.startUsd),
    depositsUsd: amount(r.depositsUsd),
    contributedUsd: amount(r.contributedUsd),
    balanceUsd: amount(r.balanceUsd),
    gainUsd: amount(r.gainUsd),
    gainPercent: percent(r.gainPercent),
    indexBalanceUsd: amount(r.indexBalanceUsd),
    indexGainUsd: amount(r.indexGainUsd),
    indexGainPercent: percent(r.indexGainPercent),
    differenceUsd: amount(r.differenceUsd),
    indexChangePercent: amount(r.indexChangePercent),
  }
}
export type BalanceSummary = NonNullable<ReturnType<typeof summary>>

export function readBalances(v: unknown) {
  const r = record(v)
  return {
    depositsKnownFrom:
      r.depositsKnownFrom === null ? null : day(r.depositsKnownFrom),
    depositsKnownThrough:
      r.depositsKnownThrough === null ? null : day(r.depositsKnownThrough),
    records: list(r.records, balance),
    // The calendar periods that have a result.
    periods: list(r.periods, readPeriod),
    summary: summary(r.summary),
  }
}
export type Balances = ReturnType<typeof readBalances>

// The API has the same limits. The index was never below 500 since 2000.
export const validBalance = (value: string) =>
  /^\d{1,12}(?:\.\d{1,2})?$/.test(value)
export const validLevel = (value: string) =>
  /^\d{3,6}(?:\.\d{1,4})?$/.test(value) && Number(value) >= 500

export function balanceError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'DateTaken') return 'bl.taken'
    if (error.code === 'InvalidInput') return 'bl.invalid'
    if (error.code || [401, 403].includes(error.status)) {
      const known = tradingError(error)
      if (known !== 'tr.failed') return known
    }
  }
  return 'bl.failed'
}
