import { describe, expect, it } from 'vitest'
import { appRelease } from './version'

describe('app version', () => {
  it('ends with the build number of the release', () => {
    expect(appRelease('1.0.0', '89', '2027-01-02')).toEqual({
      version: '1.0.89',
      date: '2027-01-02',
    })
  })
  it('marks a local build', () => {
    expect(appRelease('1.4.0')).toEqual({ version: '1.4-dev', date: '' })
  })
  it.each([
    ['1.0', '89', '2027-01-02'],
    ['1.0.0', '', '2027-01-02'],
    ['1.0.0', '89', ''],
    ['1.0.0', '0', '2027-01-02'],
    ['1.0.0', '89a', '2027-01-02'],
    ['1.0.0', '89', '02.01.2027'],
  ])('stops a build with wrong values: %s, %s, %s', (version, build, date) => {
    expect(() => appRelease(version, build, date)).toThrow()
  })
})
