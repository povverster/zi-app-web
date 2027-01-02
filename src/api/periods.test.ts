import { describe, expect, it } from 'vitest'
import { periodKind, periodsWith, recentPeriods, validPeriod } from './periods'

describe('periods', () => {
  it.each([
    ['2026-02-01', '2026-02-28', 'month'],
    ['2024-02-01', '2024-02-29', 'month'],
    ['2024-02-01', '2024-02-28', null],
    ['2026-10-01', '2026-12-31', 'quarter'],
    ['2026-11-01', '2027-01-31', null],
    ['2026-01-01', '2026-12-31', 'year'],
    ['2026-07-01', '2027-06-30', null],
    ['2026-01-02', '2026-12-31', null],
  ])('%s to %s is %s', (from, to, kind) =>
    expect(periodKind({ from, to })).toBe(kind),
  )
  it('finds the months, quarters and years of some days', () => {
    expect(periodsWith([])).toEqual([])
    expect(periodsWith(['2024-02-29', '2025-12-31', '2024-02-01'])).toEqual([
      { from: '2025-12-01', to: '2025-12-31' },
      { from: '2024-02-01', to: '2024-02-29' },
      { from: '2025-10-01', to: '2025-12-31' },
      { from: '2024-01-01', to: '2024-03-31' },
      { from: '2025-01-01', to: '2025-12-31' },
      { from: '2024-01-01', to: '2024-12-31' },
    ])
  })
  it('counts the last days and months from today', () => {
    expect(recentPeriods('2027-01-02')).toEqual({
      week: { from: '2026-12-27', to: '2027-01-02' },
      today: { from: '2027-01-02', to: '2027-01-02' },
      yesterday: { from: '2027-01-01', to: '2027-01-01' },
      previousMonth: { from: '2026-12-01', to: '2026-12-31' },
      currentMonth: { from: '2027-01-01', to: '2027-01-31' },
    })
  })
  it('accepts only real days in the right order', () => {
    expect(validPeriod('2026-02-28', '2026-02-28')).toEqual({
      from: '2026-02-28',
      to: '2026-02-28',
    })
    for (const [from, to] of [
      ['', '2026-02-28'],
      ['2026-02-28', ''],
      ['2026-02-29', '2026-03-01'],
      ['2026-03-01', '2026-02-28'],
      ['0026-03-01', '2026-02-28'],
      ['all', 'time'],
    ])
      expect(validPeriod(from!, to!)).toBeNull()
  })
})
