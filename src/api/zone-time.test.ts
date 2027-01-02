import { describe, expect, it } from 'vitest'
import { readMoment, zoneStart, zoneTime } from './zone-time'

describe('time zones', () => {
  it.each([
    ['Europe/Kyiv', '2025-07-01', '16:45', '2025-07-01T16:45:00+03:00'],
    ['Europe/Kyiv', '2025-01-15', '16:45:07', '2025-01-15T16:45:07+02:00'],
    ['America/New_York', '2025-07-01', '09:45', '2025-07-01T09:45:00-04:00'],
    ['America/New_York', '2025-01-15', '09:45', '2025-01-15T09:45:00-05:00'],
    // Europe and America change their clocks on different days.
    ['Europe/Kyiv', '2025-03-20', '15:45', '2025-03-20T15:45:00+02:00'],
    ['America/New_York', '2025-03-20', '09:45', '2025-03-20T09:45:00-04:00'],
    ['UTC', '2025-07-01', '00:00', '2025-07-01T00:00:00Z'],
    ['+01:00', '2025-07-01', '09:45', '2025-07-01T09:45:00+01:00'],
  ])('writes and reads %s, %s %s', (zone, day, time, moment) => {
    expect(zoneStart(zone, day, time)).toBe(moment)
    expect(readMoment(moment)).toEqual({ day, time, zone })
  })
  it.each([
    ['Europe/Kyiv', '2025-02-29', '10:00'],
    // The clocks skip this hour.
    ['Europe/Kyiv', '2025-03-30', '03:30'],
    ['America/New_York', '2025-03-09', '02:30'],
    ['UTC', '2025-01-01', '24:00'],
    ['UTC', '2025-01-01', '10:60'],
    ['UTC', '2025-01-01', ''],
    ['UTC', '', '10:00'],
    ['+01:00', '2025-02-30', '10:00'],
  ])('refuses %s, %s %s', (zone, day, time) => {
    expect(zoneStart(zone, day, time)).toBeNull()
  })
  it('reads what a broker or an import recorded', () => {
    expect(readMoment('2025-12-31T23:50:00.123456-05:00')).toEqual({
      day: '2025-12-31',
      time: '23:50',
      zone: 'America/New_York',
    })
    expect(readMoment('2025-12-31T14:50:09+00:00')).toEqual({
      day: '2025-12-31',
      time: '14:50:09',
      zone: 'UTC',
    })
    expect(readMoment('yesterday')).toBeNull()
  })
  it('shows a moment in each zone', () => {
    const moment = '2025-01-15T23:30:00Z'
    expect(zoneTime('UTC', moment)).toBe('2025-01-15 23:30')
    expect(zoneTime('Europe/Kyiv', moment)).toBe('2025-01-16 01:30')
    expect(zoneTime('America/New_York', moment)).toBe('2025-01-15 18:30')
  })
})
