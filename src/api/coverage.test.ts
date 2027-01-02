import { describe, expect, it } from 'vitest'
import { gapClass, unknownDays } from './coverage'

describe('unknown days', () => {
  it.each([
    // The whole period is known.
    ['2025-12-31', '2025-12-31', '2026-02-10', 0],
    ['2026-01-15', '2025-12-31', '2026-02-10', 0],
    // The files were exported on the last day of the year, which was not over.
    ['2025-12-30', '2025-12-31', '2026-02-10', 1],
    // Today and the future cannot be known yet, so yesterday is enough.
    ['2026-02-09', '2026-02-10', '2026-02-10', 0],
    ['2026-02-09', '2026-12-31', '2026-02-10', 0],
    ['2026-02-08', '2026-12-31', '2026-02-10', 1],
    // Summer time starts between these days.
    ['2026-03-01', '2026-04-01', '2026-05-01', 31],
    ['2026-02-28', '2026-04-01', '2026-05-01', 32],
  ])('%s to %s on %s is %i', (through, end, today, days) =>
    expect(unknownDays(through, end, today)).toBe(days),
  )

  it('uses the current day', () =>
    expect(unknownDays('2025-12-30', '2025-12-31')).toBe(1))

  it('warns only after a month', () =>
    expect([1, 31, 32].map(gapClass)).toEqual([
      'perf-note',
      'perf-note',
      'perf-warning',
    ]))
})
