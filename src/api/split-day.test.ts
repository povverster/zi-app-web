import { describe, expect, it } from 'vitest'
import { newYorkTime, splitDay, splitStart } from './split-day'

describe('split day', () => {
  it.each([
    ['2024-10-11', '2024-10-11T00:00:00-04:00'],
    ['2025-01-15', '2025-01-15T00:00:00-05:00'],
    // The clocks change at 02:00, so these days start with the old offset.
    ['2024-03-10', '2024-03-10T00:00:00-05:00'],
    ['2024-03-11', '2024-03-11T00:00:00-04:00'],
    ['2024-11-03', '2024-11-03T00:00:00-04:00'],
    ['2024-11-04', '2024-11-04T00:00:00-05:00'],
    ['2024-02-29', '2024-02-29T00:00:00-05:00'],
  ])('starts %s at midnight in New York', (day, start) => {
    expect(splitStart(day)).toBe(start)
    expect(newYorkTime(start)).toBe(day + ' 00:00')
    expect(splitDay(new Date(start).toISOString())).toBe(day)
  })
  it.each([
    '',
    '2025-02-29',
    '2024-02-31',
    '2024-13-01',
    '0024-10-11',
    '1969-12-31',
    '20244-10-11',
    '11.10.2024',
    '2024-10-11T00:00:00-04:00',
  ])('refuses %s', (day) => {
    expect(splitStart(day)).toBeNull()
  })
  it.each([
    // Midnight in Kyiv and in UTC is the evening before in New York.
    ['2024-10-10T21:00:00Z', '2024-10-11'],
    ['2024-10-11T00:00:00Z', '2024-10-11'],
    ['2024-10-11T12:00:00Z', '2024-10-11'],
    ['2024-10-11T19:59:00Z', '2024-10-11'],
    ['2024-10-11T20:00:00Z', '2024-10-12'],
  ])('reads %s as %s', (effectiveAtUtc, day) => {
    expect(splitDay(effectiveAtUtc)).toBe(day)
  })
})
