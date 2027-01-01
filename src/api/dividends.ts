import { amount, day, list, optional, record, year } from './ledger-values'

function total(v: unknown) {
  const r = record(v)
  return {
    receivedUsd: amount(r.receivedUsd),
    withheldUsd: amount(r.withheldUsd),
  }
}
function payment(v: unknown) {
  const r = record(v)
  return { ...total(r), date: day(r.date), symbol: optional(r.symbol) }
}
export type DividendPayment = ReturnType<typeof payment>

export function readDividends(v: unknown) {
  const r = record(v)
  return {
    knownFrom: r.knownFrom === null ? null : day(r.knownFrom),
    knownThrough: r.knownThrough === null ? null : day(r.knownThrough),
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
  }
}
export type Dividends = ReturnType<typeof readDividends>
