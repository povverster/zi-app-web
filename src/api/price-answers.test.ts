import { afterEach, expect, it, vi } from 'vitest'
import {
  answerKey,
  answersQuery,
  firstAnswers,
  readPriceAnswers,
  readPriceState,
} from './price-answers'

afterEach(() => vi.useRealTimers())

const asset = {
  symbol: 'DEMO.US',
  pricesThrough: '2025-12-30',
  isOld: false,
  error: null,
  askedAtUtc: '2025-12-30T22:15:04Z',
}
const state = { checkedAtUtc: null, requests: 5, failed: 1, assets: [asset] }
const answer = {
  id: '019a0000-0000-7000-8000-000000000001',
  symbol: 'DEMO.US',
  askedAtUtc: '2025-12-30T22:15:04Z',
  fromDay: '2025-12-16',
  milliseconds: 320,
  httpStatus: null,
  error: 'Unavailable',
  days: 0,
}
const page = {
  items: [answer],
  page: 1,
  pageSize: 20,
  totalCount: 1,
  symbols: ['DEMO.US'],
  since: '2025-11-30T22:15:00Z',
}

it('puts the assets that need attention first and uses Kyiv time', () => {
  const old = { ...asset, symbol: 'OLD.US', isOld: true }
  const wrong = { ...asset, symbol: 'BAD.US', error: 'UnknownSymbol' }
  const read = readPriceState({ ...state, assets: [asset, old, wrong] })
  expect(read.assets.map((item) => item.symbol)).toEqual([
    'OLD.US',
    'BAD.US',
    'DEMO.US',
  ])
  expect(read.current).toBe(1)
  // Midnight has already passed in Kyiv.
  expect(read.assets[0]!.askedAt).toBe('2025-12-31 00:15')
})
it('offers the periods since the oldest answer', () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-01-05T12:00:00') })
  const { periods, items } = readPriceAnswers(page)
  expect(items[0]!.askedAt).toBe('2025-12-31 00:15')
  expect(periods.map((period) => period.from)).toEqual([
    // December begins in Kyiv before it begins in UTC.
    '2026-01-01',
    '2025-12-01',
    '2026-01-01',
    '2025-10-01',
    '2026-01-01',
    '2025-01-01',
  ])
  expect(readPriceAnswers({ ...page, since: null }).periods).toEqual([])
})
it('refuses answers that it does not understand', () => {
  for (const change of [
    { failed: -1 },
    { checkedAtUtc: 'yesterday' },
    { assets: [{ ...asset, error: 'Other' }] },
    { assets: [{ ...asset, pricesThrough: '30.12.2025' }] },
  ])
    expect(() => readPriceState({ ...state, ...change })).toThrow()
  for (const change of [
    { totalCount: null },
    { symbols: [1] },
    { items: [{ ...answer, days: 1.5 }] },
    { items: [{ ...answer, error: '' }] },
  ])
    expect(() => readPriceAnswers({ ...page, ...change })).toThrow()
})
it('tells the kinds of answers apart', () => {
  const key = (
    error: Parameters<typeof answerKey>[0]['error'],
    httpStatus: number | null,
  ) => answerKey({ error, httpStatus })
  expect([
    key(null, 200),
    key('Unavailable', null),
    key('Unavailable', 403),
    key('Unavailable', 200),
    key('UnknownSymbol', 200),
    key('InvalidResponse', 200),
  ]).toEqual([
    'pa.Received',
    'pa.noAnswer',
    'pa.refused',
    'pa.errorAnswer',
    'pa.UnknownSymbol',
    'pa.InvalidResponse',
  ])
})
it('sends only the filters that are in use', () => {
  expect(answersQuery(firstAnswers)).toBe('page=1&pageSize=20')
  expect(
    answersQuery({
      ...firstAnswers,
      page: 2,
      size: 50,
      symbol: 'DEMO.US',
      outcome: 'Failed',
      from: '2025-12-01',
      to: '2025-12-31',
    }),
  ).toBe(
    'page=2&pageSize=50&symbol=DEMO.US&outcome=Failed&from=2025-12-01&to=2025-12-31',
  )
})
