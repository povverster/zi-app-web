import { describe, expect, it } from 'vitest'
import {
  hasMoment,
  inZone,
  joinMoment,
  readMoment,
  splitMoment,
  zoneStart,
  zoneTime,
} from './zone-time'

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
  it.each([
    ['2025-02-03T21:00:00Z', '2025-02-03T23:00:00+02:00'],
    ['2025-07-31T22:15:09.123456+00:00', '2025-08-01T01:15:09.123456+03:00'],
    // 03:30 happens twice when the clocks go back. Each keeps its own moment.
    ['2025-10-26T00:30:00Z', '2025-10-26T03:30:00+03:00'],
    ['2025-10-26T01:30:00Z', '2025-10-26T03:30:00+02:00'],
  ])('writes %s in Kyiv time', (moment, kyiv) => {
    expect(inZone('Europe/Kyiv', moment)).toBe(kyiv)
    expect(splitMoment(kyiv).zone).toMatch(/^(Europe\/Kyiv|\+02:00)$/)
  })
  it('keeps what a form holds until it is a timestamp', () => {
    const start = splitMoment('')
    expect(start).toEqual({ day: '', time: '', zone: 'Europe/Kyiv' })
    expect(hasMoment('')).toBe(false)
    const zone = joinMoment({ ...start, zone: 'UTC' })
    expect(splitMoment(zone)).toEqual({ day: '', time: '', zone: 'UTC' })
    expect(hasMoment(zone)).toBe(false)
    const day = joinMoment({ ...splitMoment(zone), day: '2025-07-01' })
    expect(splitMoment(day).day).toBe('2025-07-01')
    expect(hasMoment(day)).toBe(true)
    expect(joinMoment({ ...splitMoment(day), time: '10:15' })).toBe(
      '2025-07-01T10:15:00Z',
    )
  })
})
