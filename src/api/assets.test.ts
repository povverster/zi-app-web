import { describe, expect, it } from 'vitest'
import { isIsin, namePattern, symbolPattern } from './assets'

// Browsers compile the pattern attribute like this.
const matches = (pattern: string, value: string) =>
  new RegExp('^(?:' + pattern + ')$', 'v').test(value)

describe('asset rules', () => {
  // The API tests use the same values, so both sides accept and refuse the same text.
  it.each([
    [' brk.b ', true],
    ['BF-B', true],
    ['3M', true],
    ['VO O', false],
    ['VOO.', false],
    ['A..B', false],
    ['$VOO', false],
    ['EUR/USD', false],
    ['V\u041E\u041E', false], // Cyrillic letters that look like VOO.
  ])('symbol %s', (value, expected) =>
    expect(matches(symbolPattern, value)).toBe(expected),
  )
  it.each([
    ['  Invented\u00A0 Total   Fund  ', true],
    ['AT&T Inc. (Class A)', true],
    ['L\u2019Or\u00E9al 20+ Year \u2013 Fund\u00AE', true],
    ['123 - 456', false],
    ['V\u0430nguard', false], // A Cyrillic letter in a Latin word.
    ['Fund\u200B', false],
  ])('name %s', (value, expected) =>
    expect(matches(namePattern, value)).toBe(expected),
  )
  it.each([
    [' us0378331005 ', true],
    ['AU0000XVGZA3', true],
    ['GB0002634946', true],
    ['US0378331006', false],
    ['US0373831005', false],
    ['US037833100', false],
    ['120378331005', false],
  ])('ISIN %s', (value, expected) => expect(isIsin(value)).toBe(expected))
})
