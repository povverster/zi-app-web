import { day, list, optional, record, text } from './ledger-values'
import { firstPage, isPage, pagingQuery } from './paging'
import { periodsWith, today } from './periods'
import { zoneTime } from './zone-time'

const errors = ['Unavailable', 'UnknownSymbol', 'InvalidResponse'] as const
/** Failed means any of the errors. */
export const outcomes = ['Received', 'Failed', ...errors] as const

/** The names of the catalog instead of those of the price source: DEMO.US and SP500.IDX. */
export const assetName = (symbol: string) =>
  symbol.replace(/\.US$/, '').replace(/^SP500\.IDX$/, 'S&P 500')

const fail = (): never => {
  throw new Error('Invalid answer about prices')
}
export const readPriceError = (v: unknown) =>
  errors.find((known) => known === v) ?? fail()
const optionalError = (v: unknown) => (v === null ? null : readPriceError(v))
const count = (v: unknown) =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : fail()
/** The day and time in Kyiv, as the filter uses them. */
const moment = (v: unknown) => {
  const time = text(v)
  return Number.isNaN(Date.parse(time)) ? fail() : zoneTime('Europe/Kyiv', time)
}

/** How each asset stands, those that need attention first. */
export function readPriceState(v: unknown) {
  const r = record(v)
  const assets = list(r.assets, (item) => {
    const asset = record(item)
    return {
      symbol: text(asset.symbol),
      pricesThrough:
        asset.pricesThrough === null ? null : day(asset.pricesThrough),
      isOld: asset.isOld === true,
      error: optionalError(asset.error),
      askedAt: asset.askedAtUtc === null ? null : moment(asset.askedAtUtc),
    }
  })
  const wrong = (asset: (typeof assets)[number]) =>
    Number(asset.isOld || asset.error !== null)
  return {
    checkedAt: r.checkedAtUtc === null ? null : moment(r.checkedAtUtc),
    requests: count(r.requests),
    failed: count(r.failed),
    current: assets.filter((asset) => !wrong(asset)).length,
    assets: assets.sort((a, b) => wrong(b) - wrong(a)),
  }
}
export type PriceState = ReturnType<typeof readPriceState>

/** The result of a request in words, as the key of its text. */
export const answerKey = (answer: {
  error: (typeof errors)[number] | null
  httpStatus: number | null
}) => {
  if (answer.error === 'Unavailable')
    return answer.httpStatus === null
      ? 'pa.noAnswer'
      : answer.httpStatus >= 400
        ? 'pa.refused'
        : 'pa.errorAnswer'
  return 'pa.' + (answer.error ?? 'Received')
}
const answer = (v: unknown) => {
  const r = record(v)
  return {
    id: text(r.id),
    symbol: text(r.symbol),
    askedAt: moment(r.askedAtUtc),
    fromDay: day(r.fromDay),
    milliseconds: count(r.milliseconds),
    httpStatus: r.httpStatus === null ? null : count(r.httpStatus),
    error: optionalError(r.error),
    days: count(r.days),
  }
}
export function readPriceAnswers(v: unknown) {
  if (!isPage(v)) fail()
  const r = record(v)
  const since = optional(r.since)
  return {
    items: list(r.items, answer),
    totalCount: count(r.totalCount),
    symbols: list(r.symbols, text),
    periods: since === null ? [] : periodsSince(moment(since).slice(0, 10)),
  }
}
export type PriceAnswers = ReturnType<typeof readPriceAnswers>

/** The calendar periods from that day until today. */
function periodsSince(first: string) {
  const days = [today()]
  for (let time = Date.parse(first); time < Date.parse(days[0]!); time += 864e5)
    days.push(new Date(time).toISOString().slice(0, 10))
  return periodsWith(days)
}

/** Empty filters are not sent. */
export const firstAnswers = {
  ...firstPage,
  symbol: '',
  outcome: '',
  from: '',
  to: '',
}
export type AnswersView = typeof firstAnswers
export const answersQuery = ({ page, size, ...filters }: AnswersView) =>
  new URLSearchParams(
    Object.entries({ ...pagingQuery({ page, size }), ...filters }).filter(
      ([, value]) => value,
    ),
  ).toString()
