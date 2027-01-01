import { expect, it } from 'vitest'
import { readSettings, taxError, validPercent } from './tax-settings'
import { ApiError } from './client'
const id = '00000000-0000-4000-8000-000000000001'
const rates = {
  id,
  taxYear: 2025,
  createdAtUtc: '2026-01-01T00:00:00Z',
  investmentIncomePercent: '18',
  militaryPercent: '5',
  dividendIncomePercent: '9',
}
it('accepts zero and up to four decimal places within the percentage range', () => {
  for (const s of ['0', '100', '100.0000', '99.9999', '0.0001', '0018.5'])
    expect(validPercent(s)).toBe(true)
  for (const s of [
    '100.0001',
    '-1',
    '101',
    '3.22222',
    '',
    '1e2',
    '18,5',
    ' 18',
    'NaN',
  ])
    expect(validPercent(s)).toBe(false)
  expect(() => readSettings({ ...rates, militaryPercent: 5 })).toThrow()
})
it('explains the errors of the tax settings', () => {
  expect(taxError(new ApiError(404))).toBe('tx.unavailable')
  expect(taxError(new ApiError(400, 'InvalidInput'))).toBe('tx.InvalidInput')
  expect(taxError(new ApiError(401))).toBe('auth.expired')
})
