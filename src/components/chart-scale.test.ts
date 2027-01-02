import { expect, it } from 'vitest'
import { chartPlace, chartScale, chartStops } from './chart-scale'

it('puts round amounts on the axis and all values between them', () => {
  expect(chartScale([12000, 22113]).ticks).toEqual([10000, 15000, 20000, 25000])
  const { ticks, top } = chartScale([0, 310.5, -60.2])
  expect(ticks).toEqual([-100, 0, 100, 200, 300, 400])
  expect([top(400), top(150), top(-100)]).toEqual([0, 50, 100])
})
it('also works with one amount', () => {
  for (const values of [[0], [100], [100, 100], [-5]]) {
    const { ticks, top } = chartScale(values)
    expect(ticks.length).toBeGreaterThan(1)
    expect(top(values[0]!)).toBeGreaterThanOrEqual(0)
    expect(top(values[0]!)).toBeLessThanOrEqual(100)
  }
})
it('spreads the days and the bars over the whole width', () => {
  expect([1, 2, 250].map(chartStops)).toEqual([
    [0],
    [0, 1],
    [0, 62, 125, 187, 249],
  ])
  expect([0, 1, 2].map((i) => chartPlace(i, 3))).toEqual([0, 50, 100])
  expect([0, 1].map((i) => chartPlace(i, 2, true))).toEqual([25, 75])
  expect(chartPlace(0, 1)).toBe(50)
})
