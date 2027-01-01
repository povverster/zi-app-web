import { expect, it } from 'vitest'
import { complete, emptyReport, report } from '../test/tax-report'
import { ApiError } from './client'
import {
  lastFinishedQuarter,
  onlyYear,
  quarterPeriod,
  readTaxReport,
  taxReportError,
  taxReportPath,
  yearPeriod,
} from './tax-report'

it('turns a year and a quarter into their first and last day', () => {
  expect(yearPeriod(2024)).toEqual({ from: '2024-01-01', to: '2024-12-31' })
  expect([1, 2, 3, 4].map((quarter) => quarterPeriod(2024, quarter))).toEqual([
    { from: '2024-01-01', to: '2024-03-31' },
    { from: '2024-04-01', to: '2024-06-30' },
    { from: '2024-07-01', to: '2024-09-30' },
    { from: '2024-10-01', to: '2024-12-31' },
  ])
})
it.each([
  ['2026-01-01T00:00:00Z', 2025, 4],
  ['2026-03-31T23:59:59Z', 2025, 4],
  ['2026-04-01T00:00:00Z', 2026, 1],
  ['2026-12-31T23:59:59Z', 2026, 3],
])('finds the last finished quarter on %s', (now, year, quarter) => {
  expect(lastFinishedQuarter(new Date(now))).toEqual({ year, quarter })
})
it('names a year only when the period is exactly one year', () => {
  expect(onlyYear(yearPeriod(2025))).toBe('2025')
  expect(onlyYear({ from: '2024-01-01', to: '2025-12-31' })).toBeNull()
  expect(onlyYear({ from: '2025-01-02', to: '2025-12-31' })).toBeNull()
  expect(onlyYear({ from: '2025-01-01', to: '2025-12-30' })).toBeNull()
})
it('asks for one portfolio or for all of them', () => {
  const period = quarterPeriod(2025, 1)
  expect(taxReportPath(period)).toBe(
    '/api/tax-report?from=2025-01-01&to=2025-03-31',
  )
  expect(taxReportPath(period, 'x')).toBe(
    '/api/tax-report?from=2025-01-01&to=2025-03-31&portfolioId=x',
  )
})
it('reads a report and keeps every amount as it was sent', () => {
  const data = complete(report)
  expect(readTaxReport(data)).toEqual(data)
  expect(readTaxReport(complete(emptyReport)).report!.years).toEqual([])
})
it('rejects a response that is not complete or not consistent', () => {
  const missing = {
    portfolioId: report.portfolios[0]!.id,
    portfolioName: 'Invented growth',
    isArchived: false,
    trades: 1,
    dividends: 0,
  }
  const year = report.years[0]!
  for (const wrong of [
    null,
    complete(null),
    { ...complete(report), yearsWithoutTaxRates: [2025] },
    { ...complete(report), missingRates: [missing] },
    { ...complete(null), missingRates: [{ ...missing, trades: -1 }] },
    complete({ ...report, totalTaxUah: 529.72 }),
    complete({ ...report, totalTaxUah: undefined }),
    complete({ ...report, to: '31.12.2025' }),
    complete({ ...report, assetSales: undefined }),
    complete({ ...report, assetDividends: undefined }),
    complete({
      ...report,
      assetSales: [
        {
          ...report.assetSales[0]!,
          total: { ...report.assetSales[0]!.total, costUah: 16556 },
        },
      ],
    }),
    complete({ ...report, years: [{ ...year, earlierLossUah: undefined }] }),
    complete({
      ...report,
      years: [{ ...year, sales: { ...year.sales, taxableUah: undefined } }],
    }),
  ])
    expect(() => readTaxReport(wrong)).toThrow()
  expect(
    readTaxReport({ ...complete(null), missingRates: [missing] }).missingRates,
  ).toEqual([missing])
})
it('explains the errors of the report', () => {
  expect(taxReportError(new ApiError(400, 'InvalidInput'))).toBe('rp.dateError')
  expect(taxReportError(new ApiError(409, 'InvalidLedger'))).toBe(
    'rp.InvalidLedger',
  )
  expect(taxReportError(new ApiError(409, 'TooLarge'))).toBe('rp.TooLarge')
  expect(taxReportError(new ApiError(404))).toBe('tr.missing')
})
