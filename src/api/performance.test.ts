import { expect, it } from 'vitest'
import { readCash, readPerformance } from './performance'

const date = '2025-02-03'
const point = {
  date,
  cashUsd: '0',
  securitiesUsd: null,
  valueUsd: null,
  depositsUsd: null,
  withdrawalsUsd: null,
  netDividendsUsd: null,
  dailyPercent: null,
  portfolioPercent: null,
  portfolioSince: null,
  comparison: null,
  gaps: ['MissingSecurityClose'],
}
const series = {
  from: date,
  to: '2025-02-06',
  source: 'fixture',
  method: 'daily-usd-twr-v1',
  benchmark: 'Sp500GrossTotalReturn',
  cashRevision: 1,
  portfolioId: '01900000-0000-7000-8000-000000000002',
  sessions: [point],
}
it('keeps missing observations separate from zero balances', () => {
  expect(readPerformance(series).sessions).toEqual([point])
})
it('rejects unknown sources, impossible dates, duplicate days and inconsistent anchors', () => {
  for (const patch of [
    { source: 'unknown' },
    { from: '2025-02-30' },
    { from: '2025-02-07', sessions: [] },
    { sessions: [point, point] },
    {
      sessions: [
        { ...point, portfolioPercent: '0', portfolioSince: '2025-02-04' },
      ],
    },
    {
      sessions: [
        {
          ...point,
          comparison: {
            since: date,
            portfolioPercent: '0',
            benchmarkPercent: '0',
            spreadPercentagePoints: '0',
          },
        },
      ],
    },
  ]) {
    expect(() => readPerformance({ ...series, ...patch })).toThrow()
  }
})
const movement = {
  kind: 'Deposit',
  amountUsd: '9007199254740993.000000000001',
  effectiveAtOriginal: '2025-02-04T21:30:00.123456-05:00',
  instrumentId: null,
}
const cash = {
  revision: 2,
  openingAtUtc: date + 'T21:00:00Z',
  openingUsd: '0',
  flowsConfirmedThroughUtc: null,
  dividendsConfirmedThroughUtc: null,
  movements: [movement],
}
it('retains the precise amount, original offset and revision for a replacement', () => {
  expect(readCash(cash)).toMatchObject({
    expectedRevision: 2,
    openingAt: date + 'T23:00:00+02:00',
    openingUsd: '0',
    flowsConfirmedThrough: '',
    movements: [
      {
        amountUsd: movement.amountUsd,
        effectiveAt: movement.effectiveAtOriginal,
      },
    ],
  })
})
it('rejects inconsistent cash statements before offering to replace them', () => {
  for (const patch of [
    { revision: 0 },
    { movements: [{ ...movement, amountUsd: 1 }] },
    { movements: [{ ...movement, instrumentId: series.portfolioId }] },
  ]) {
    expect(() => readCash({ ...cash, ...patch })).toThrow()
  }
})
