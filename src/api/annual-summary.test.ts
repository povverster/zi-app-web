import { expect, it } from 'vitest'
import {
  readSummary,
  readAnnualStatus,
  validClaim,
  validAnnualAmount,
} from './annual-summary'
const id = '00000000-0000-4000-8000-000000000001'
const inputs = {
  taxYear: 2025,
  reports: [],
  externalCoverage: 'Unknown',
  externalInvestments: [],
  priorLossCoverage: 'None',
  priorLossClaims: [],
  portfolioCoverageConfirmed: true,
  noOverlapConfirmed: true,
}
const base = {
  id,
  taxYear: 2025,
  createdAtUtc: '2026-01-01T00:00:00Z',
  status: 'Draft',
  isTaxReady: false,
  schemaVersion: 'ziapp-annual-preparation-v1',
  inputs,
  portfolioInventory: [],
  omittedPortfolioIds: [],
  sourceReports: [],
  reviewIssues: [],
  selectedReportsSubtotal: {
    grossDifferenceUsd: '0',
    grossDifferenceUah: '0',
    expensesUsd: '0',
    expensesUah: '0',
    profitUsd: '0',
    profitUah: '0',
  },
  externalProfitSubtotalUah: null,
}
it('keeps unknown coverage distinct from confirmed zero and refuses mismatched coverage', () => {
  expect(readSummary(base).externalSubtotal).toBeNull()
  expect(
    readSummary({
      ...base,
      inputs: { ...inputs, externalCoverage: 'None' },
      externalProfitSubtotalUah: '0',
    }).externalSubtotal,
  ).toBe('0')
  expect(() =>
    readSummary({ ...base, externalProfitSubtotalUah: '0' }),
  ).toThrow()
  expect(() =>
    readSummary({
      ...base,
      inputs: { ...inputs, priorLossCoverage: 'Provided' },
    }),
  ).toThrow()
  expect(() => readSummary({ ...base, taxYear: 2024 })).toThrow()
})
it('reads any year and refuses a loss that is not from an earlier one', () => {
  const claim = {
    originYear: 2025,
    amountUah: '1',
    previouslyUsedUah: '0',
    evidenceReference: '2025 declaration',
  }
  const of = (taxYear: number) => ({
    ...base,
    taxYear,
    inputs: {
      ...inputs,
      taxYear,
      priorLossCoverage: 'Provided',
      priorLossClaims: [claim],
    },
  })
  expect(readSummary(of(2026))).toMatchObject({
    taxYear: 2026,
    claims: [claim],
  })
  expect(() => readSummary(of(2025))).toThrow()
})
it('preserves a declared zero and treats evidence as literal text', () => {
  const row = {
    reference: 'external',
    description: 'sale',
    coverage: 'one account',
    profitUah: '0',
    evidenceReference: '<evidence>',
  }
  const parsed = readSummary({
    ...base,
    inputs: {
      ...inputs,
      externalCoverage: 'Provided',
      externalInvestments: [row],
    },
    externalProfitSubtotalUah: '0',
  })
  expect(parsed.investments).toEqual([row])
})
it('validates signed decimals and compares prior losses at full precision', () => {
  expect(validAnnualAmount('-9999999999999999.999999999999', true)).toBe(true)
  for (const v of ['-1', '1e2', '1.1234567890123', '', '1,5'])
    expect(validAnnualAmount(v)).toBe(false)
  const c = {
    originYear: 2024,
    amountUah: '9999999999999999.000000000001',
    previouslyUsedUah: '9999999999999999.000000000002',
    evidenceReference: '2024',
  }
  expect(validClaim(c, 2025)).toBe(false)
  expect(validClaim({ ...c, previouslyUsedUah: c.amountUah }, 2025)).toBe(true)
  const recent = { ...c, originYear: 2025, previouslyUsedUah: '0' }
  expect(validClaim(recent, 2025)).toBe(false)
  expect(validClaim(recent, 2026)).toBe(true)
})
it('rejects unsupported or filing-ready comparison responses', () => {
  const status = {
    id,
    portfolioInventoryChanged: false,
    currentPortfolioInventory: [],
    sources: [],
    status: 'Current',
    isTaxReady: false,
  }
  expect(readAnnualStatus(status).status).toBe('Current')
  expect(() => readAnnualStatus({ ...status, status: 'Complete' })).toThrow()
  expect(() => readAnnualStatus({ ...status, isTaxReady: true })).toThrow()
})
