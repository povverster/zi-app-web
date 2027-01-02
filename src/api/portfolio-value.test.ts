import { expect, it } from 'vitest'
import { noValue } from '../test/value'
import { readPortfolioValue, readPriceProblems } from './portfolio-value'

const value = {
  ...noValue,
  oldPrices: [{ symbol: 'DEMO', date: '2025-12-29' }],
  points: [
    {
      date: '2025-12-30',
      valueUsd: null,
      indexUsd: '9007199254740993.01',
      contributedUsd: '0',
    },
  ],
}

it('keeps an unknown value separate from zero', () => {
  expect(readPortfolioValue(value)).toMatchObject({
    points: value.points,
    oldPrices: value.oldPrices,
    summary: null,
    now: { totalUsd: '0', cashUsd: null },
  })
})
it('refuses numbers, wrong dates and unknown reasons', () => {
  const point = value.points[0]!
  for (const change of [
    { points: [{ ...point, indexUsd: 1.5 }] },
    { points: [{ ...point, date: '30.02.2025' }] },
    { oldPrices: [{ symbol: 'DEMO' }] },
    { now: null },
  ])
    expect(() => readPortfolioValue({ ...value, ...change })).toThrow()
  expect(() =>
    readPriceProblems([
      { symbol: 'DEMO.US', reason: 'Other', pricesThrough: null },
    ]),
  ).toThrow()
})
it('shows the symbols of the catalog instead of the names of the source', () => {
  expect(
    readPriceProblems([
      { symbol: 'BRK.B.US', reason: 'UnknownSymbol', pricesThrough: null },
      {
        symbol: 'SP500.IDX',
        reason: 'Unavailable',
        pricesThrough: '2025-12-30',
      },
    ]).map((item) => item.symbol),
  ).toEqual(['BRK.B', 'S&P 500'])
})
