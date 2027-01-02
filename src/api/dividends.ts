import { amount, day, list, optional, record, year } from './ledger-values'
import { readPeriod } from './periods'

function total(v: unknown) {
  const r = record(v)
  return {
    receivedUsd: amount(r.receivedUsd),
    withheldUsd: amount(r.withheldUsd),
    beforeTaxUsd: amount(r.beforeTaxUsd),
    // Null while an NBU rate is missing.
    beforeTaxUah: r.beforeTaxUah === null ? null : amount(r.beforeTaxUah),
  }
}
export type DividendAmounts = ReturnType<typeof total>
function payment(v: unknown) {
  const r = record(v)
  return {
    ...total(r),
    date: day(r.date),
    symbol: optional(r.symbol),
    rateToUah: r.rateToUah === null ? null : amount(r.rateToUah),
  }
}
export type DividendPayment = ReturnType<typeof payment>

export function readDividends(v: unknown) {
  const r = record(v)
  return {
    knownFrom: r.knownFrom === null ? null : day(r.knownFrom),
    knownThrough: r.knownThrough === null ? null : day(r.knownThrough),
    periods: list(r.periods, readPeriod),
    total: total(r.total),
    years: list(r.years, (item) => ({
      ...total(item),
      year: year(record(item).year),
    })),
    assets: list(r.assets, (item) => ({
      ...total(item),
      symbol: optional(record(item).symbol),
      name: optional(record(item).name),
    })),
    payments: list(r.payments, payment),
    bars: list(r.bars, (item) => ({
      ...readPeriod(item),
      usd: amount(record(item).receivedUsd),
    })),
  }
}
export type Dividends = ReturnType<typeof readDividends>
