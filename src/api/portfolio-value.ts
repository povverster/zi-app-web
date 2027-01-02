import { ApiError } from './client'
import { amount, day, id, list, optional, record, text } from './ledger-values'
import { readPeriod } from './periods'
import { portfolioError } from './portfolios'

const known = (v: unknown) => (v === null ? null : amount(v))
const share = (v: unknown) => {
  const r = record(v)
  return {
    id: id(r.id),
    name: text(r.name),
    valueUsd: known(r.valueUsd),
    sharePercent: known(r.sharePercent),
  }
}
const asset = (v: unknown) => {
  const r = record(v)
  return {
    symbol: text(r.symbol),
    name: text(r.name),
    valueUsd: known(r.valueUsd),
    gainUsd: known(r.gainUsd),
    gainPercent: known(r.gainPercent),
    sharePercent: known(r.sharePercent),
  }
}
export type OwnedAsset = ReturnType<typeof asset>

/** The value at daily closing prices. Every amount that needs a missing price is null. */
export function readPortfolioValue(v: unknown) {
  const r = record(v)
  const now = record(r.now)
  const summary = r.summary === null ? null : record(r.summary)
  return {
    knownThrough: optional(r.knownThrough),
    withoutCash: list(r.withoutCash, text),
    missingPrices: list(r.missingPrices, text),
    unusualPrices: list(r.unusualPrices, text),
    oldPrices: list(r.oldPrices, (item) => {
      const { symbol, date } = record(item)
      return { symbol: text(symbol), date: day(date) }
    }),
    updating: r.updating === true,
    periods: list(r.periods, readPeriod),
    points: list(r.points, (item) => {
      const point = record(item)
      return {
        date: day(point.date),
        valueUsd: known(point.valueUsd),
        indexUsd: known(point.indexUsd),
        contributedUsd: known(point.contributedUsd),
      }
    }),
    summary: summary && {
      from: day(summary.from),
      to: day(summary.to),
      valueUsd: amount(summary.valueUsd),
      gainUsd: amount(summary.gainUsd),
      gainPercent: known(summary.gainPercent),
      differenceUsd: known(summary.differenceUsd),
    },
    now: {
      date: now.date === null ? null : day(now.date),
      totalUsd: known(now.totalUsd),
      cashUsd: known(now.cashUsd),
      cashPercent: known(now.cashPercent),
      assets: list(now.assets, asset),
      portfolios: list(now.portfolios, share),
    },
  }
}
export type PortfolioValue = ReturnType<typeof readPortfolioValue>

export const valueError = (error: unknown) =>
  error instanceof ApiError && error.status === 409
    ? 'vl.failed'
    : portfolioError(error)

const reasons = ['Unavailable', 'UnknownSymbol', 'InvalidResponse'] as const

/** For administrators: assets whose prices could not be loaded. */
export const readPriceProblems = (v: unknown) =>
  list(v, (item) => {
    const r = record(item)
    const reason = reasons.find((known) => known === r.reason)
    if (!reason) throw new Error('Unknown price problem')
    return {
      // The names of the price source: DEMO.US and SP500.IDX.
      symbol: text(r.symbol)
        .replace(/\.US$/, '')
        .replace(/^SP500\.IDX$/, 'S&P 500'),
      reason,
      pricesThrough: r.pricesThrough === null ? null : day(r.pricesThrough),
    }
  })
export type PriceProblem = ReturnType<typeof readPriceProblems>[number]
