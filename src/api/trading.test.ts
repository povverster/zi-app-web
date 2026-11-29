import { expect, it } from 'vitest'
import {
  brokerInstant,
  validAmount,
  inputDecimal,
  displayDecimal,
  nbuLink,
  tradingError,
  readTrade,
} from './trading'
import { ApiError } from './client'

it('accepts exact amounts through twelve decimal places and limits the integer part', () => {
  expect(validAmount('9999999999999999.123456789123')).toBe(true)
  expect(validAmount('0.000000000001')).toBe(true)
  for (const bad of [
    '1.0000000000001',
    '1,23',
    '1e3',
    '-1',
    '0',
    '10000000000000000',
  ])
    expect(validAmount(bad)).toBe(false)
  expect(validAmount('0', true)).toBe(true)
})
it('round-trips localized decimal separators without losing a digit', () => {
  const exact = '9007199254740993.000000000001'
  for (const language of ['uk', 'ru']) {
    expect(displayDecimal(exact, language)).toBe(
      '9007199254740993,000000000001',
    )
    expect(inputDecimal(displayDecimal(exact, language), language)).toBe(exact)
    expect(validAmount(inputDecimal('1,234.5', language))).toBe(false)
  }
  expect(validAmount(inputDecimal('1,234', 'en'))).toBe(false)
})
it('requires broker offset and accepts original fractional seconds', () => {
  expect(brokerInstant.test('2025-12-31T23:55:00.123456-05:00')).toBe(true)
  expect(brokerInstant.test('2025-12-31T23:55:00')).toBe(false)
})
it('accepts source links on the NBU HTTPS origin only', () => {
  expect(nbuLink('https://bank.gov.ua/ua/open-data')).toBe(
    'https://bank.gov.ua/ua/open-data',
  )
  for (const url of [
    'http://bank.gov.ua/x',
    'https://bank.gov.ua.example.com',
    'javascript:alert(1)',
    'https://fake@bank.gov.ua/x',
  ])
    expect(nbuLink(url)).toBeUndefined()
})
it('distinguishes missing exact rate from missing record', () => {
  expect(tradingError(new ApiError(404, 'RateMissing'))).toBe('tr.rateMissing')
  expect(tradingError(new ApiError(404))).toBe('tr.missing')
})
it('rejects numeric JSON amounts without coercion', () => {
  const id = '019a0000-0000-7000-8000-000000000001'
  const trade = {
    id,
    portfolioId: id,
    instrumentId: id,
    fifoOrderId: id,
    side: 'Buy',
    isSuperseded: false,
    executedAtOriginal: null,
    executedAtUtc: '2025-12-31T23:55:00Z',
    brokerTransactionId: null,
    rateStatus: 'Pending',
    quantity: '1',
    unitPriceUsd: '25.25',
    feeUsd: '0',
  }
  expect(readTrade(trade).unitPriceUsd).toBe('25.25')
  expect(() => readTrade({ ...trade, unitPriceUsd: 25.25 })).toThrow()
})
