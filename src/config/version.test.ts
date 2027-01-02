import { describe, expect, it } from 'vitest'
import { appRelease } from './version'

describe('app version', () => {
  it('has the day of the release', () => {
    expect(appRelease('1.2.3', '2027-01-02')).toEqual({
      version: '1.2.3',
      date: '2027-01-02',
    })
  })
  it('has no day in a local build', () => {
    expect(appRelease('1.2.3')).toEqual({ version: '1.2.3', date: '' })
  })
  it.each([
    ['1.2', '2027-01-02'],
    ['1.2.3-beta', '2027-01-02'],
    ['1.2.3', '02.01.2027'],
  ])('stops a build with wrong values: %s, %s', (version, date) => {
    expect(() => appRelease(version, date)).toThrow()
  })
})
