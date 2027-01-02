import { day, record } from './ledger-values'

/** Two calendar days. Both belong to the period. */
export type Period = { from: string; to: string }
export type PeriodKind = 'month' | 'quarter' | 'year'
export const periodKinds: PeriodKind[] = ['month', 'quarter', 'year']

export function readPeriod(v: unknown): Period {
  const r = record(v)
  return { from: day(r.from), to: day(r.to) }
}
export const samePeriod = (a: Period | null, b: Period | null) =>
  a?.from === b?.from && a?.to === b?.to

const iso = (date: Date) => date.toISOString().slice(0, 10)
const monthsFrom = (day: string, months: number): Period => {
  const [year, month] = day.split('-').map(Number) as [number, number]
  return {
    from: iso(new Date(Date.UTC(year, month - 1, 1))),
    to: iso(new Date(Date.UTC(year, month - 1 + months, 0))),
  }
}

const lengths = { month: 1, quarter: 3, year: 12 }
/** The calendar months, quarters and years with at least one of these days, newest first. */
export const periodsWith = (days: string[]) =>
  periodKinds.flatMap((kind) => {
    const starts = days.map((day) => {
      const month = Number(day.slice(5, 7)) - 1
      const first = month - (month % lengths[kind]) + 1
      return day.slice(0, 5) + String(first).padStart(2, '0') + '-01'
    })
    return [...new Set(starts)]
      .sort()
      .reverse()
      .map((start) => monthsFrom(start, lengths[kind]))
  })

/** Tells a calendar month, quarter or year from any other dates. */
export function periodKind(period: Period): PeriodKind | null {
  const month = Number(period.from.slice(5, 7)) - 1
  return (
    periodKinds.find(
      (kind) =>
        month % lengths[kind] === 0 &&
        samePeriod(period, monthsFrom(period.from, lengths[kind])),
    ) ?? null
  )
}

/** The date on the user's clock. */
export function today() {
  const now = new Date()
  return iso(new Date(now.getTime() - now.getTimezoneOffset() * 60_000))
}
export function recentPeriods(now: string) {
  const ago = (days: number) => iso(new Date(Date.parse(now) - days * 864e5))
  const current = monthsFrom(now, 1)
  const before = iso(new Date(Date.parse(current.from) - 864e5))
  return {
    week: { from: ago(6), to: now },
    today: { from: now, to: now },
    yesterday: { from: ago(1), to: ago(1) },
    previousMonth: monthsFrom(before, 1),
    currentMonth: current,
  }
}

/** Dates that a person typed, or null when they are not a period. */
export function validPeriod(from: string, to: string): Period | null {
  const real = (value: string) =>
    /^[2-9]\d{3}-\d\d-\d\d$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    iso(new Date(value)) === value
  return real(from) && real(to) && from <= to ? { from, to } : null
}
