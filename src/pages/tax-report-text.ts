import type { TFunction } from 'i18next'
import { gapClass, unknownDays } from '../api/coverage'
import {
  onlyYear,
  type TaxDividend,
  type TaxPortfolio,
  type TaxReport,
} from '../api/tax-report'

export type Texts = {
  t: TFunction
  day: (value: string) => string
  money: (value: string) => string
}
export const isZero = (amount: string) => !/[1-9]/.test(amount)
const today = (report: TaxReport) => report.generatedAtUtc.slice(0, 10)

export function reportTitle(report: TaxReport, { t, day }: Texts) {
  const year = onlyYear(report)
  return year
    ? t('rp.forYear', { year })
    : t('rp.forDates', { from: day(report.from), to: day(report.to) })
}
/** What the reader must know about the period before using the tax. */
export function periodNotes(report: TaxReport, { t }: Texts) {
  const parts = report.years.filter((row) => row.earlierLossUah === null)
  return [
    ...(parts.length
      ? [t('rp.part', { years: parts.map((row) => row.year).join(', ') })]
      : []),
    ...(report.to >= today(report) ? [t('rp.unfinished')] : []),
  ]
}
/** The loss that is left after the last year of the report. */
export function lossNote(report: TaxReport, { t, money }: Texts) {
  const last = report.years.at(-1)
  return last?.nextYearsLossUah && !isZero(last.nextYearsLossUah)
    ? t('rp.nextLoss', {
        amount: money(last.nextYearsLossUah.replace('-', '')),
        year: last.year,
      })
    : ''
}
const startsLate = (report: TaxReport, { dividendsFrom }: TaxPortfolio) =>
  dividendsFrom !== null && dividendsFrom >= report.from
const lastDays = (report: TaxReport, { dividendsThrough }: TaxPortfolio) =>
  dividendsThrough
    ? unknownDays(dividendsThrough, report.to, today(report))
    : Infinity
/** A few missing days at the end are normal. Anything else needs a warning. */
export const dividendNotesClass = (report: TaxReport, item: TaxPortfolio) =>
  gapClass(startsLate(report, item) ? Infinity : lastDays(report, item))
/** Which days of the period can have dividends the app does not know about. */
export function dividendNotes(
  report: TaxReport,
  item: TaxPortfolio,
  { t, day }: Texts,
) {
  return [
    ...(startsLate(report, item)
      ? [t('dv.from', { date: day(item.dividendsFrom!) })]
      : []),
    ...(!item.dividendsThrough
      ? [t('dv.unconfirmed')]
      : lastDays(report, item) > 0
        ? [t('dv.through', { date: day(item.dividendsThrough) })]
        : []),
  ]
}
/** How many sales or dividends the portfolios have together. */
export function countText(
  kind: 'sales' | 'dividends',
  portfolios: TaxPortfolio[],
  t: TFunction,
) {
  const total =
    kind === 'sales'
      ? // A sale of units from several purchases has several rows.
        new Set(
          portfolios.flatMap((item) =>
            item.saleRows.map((row) => row.saleTradeId),
          ),
        ).size
      : portfolios.flatMap((item) => item.dividendRows).length
  return t(kind === 'sales' ? 'rp.saleCount' : 'rp.dividendCount', { total })
}
/** The broker can cancel a dividend, or pay its tax back later. */
export const dividendKind = (row: TaxDividend, t: TFunction) =>
  row.beforeTaxUsd.startsWith('-')
    ? t('ci.cancelled')
    : row.rateToUah === null
      ? t('ci.refund')
      : ''
