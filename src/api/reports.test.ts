import { expect, it } from 'vitest'
import { ApiError } from './client'
import { rateBlockers, readComparison, readDraft, reportPage } from './reports'
const id = '00000000-0000-4000-8000-000000000001'
const header = {
  id,
  portfolioId: id,
  taxYear: 2025,
  status: 'Draft',
  isTaxReady: false,
  calculationVersion: 'v2',
  createdAtUtc: '2026-01-01T00:00:00Z',
}
const exact = '-0.0000000000000000000000000001'
const draft = {
  ...header,
  schemaVersion: 'ziapp-draft-report-v1',
  inputs: {
    portfolio: { id, name: 'Portfolio', baseCurrencyCode: 'USD' },
    instruments: [],
    trades: [],
    rates: [],
    splits: [],
  },
  matches: [],
  totals: {
    grossDifferenceUsd: exact,
    grossDifferenceUah: exact,
    expensesUsd: '0',
    expensesUah: '0',
    profitUsd: exact,
    profitUah: exact,
  },
  yearPolicyVersion: 'broker',
  roundingPolicyVersion: 'full',
  inputSha256: 'digest',
  replayThroughUtc: null,
}
it('retains every signed decimal digit and rejects numeric monetary fields', () => {
  expect(readDraft(draft).totals.profitUah).toBe(exact)
  expect(() =>
    readDraft({ ...draft, totals: { ...draft.totals, profitUah: 0 } }),
  ).toThrow()
})
it('keeps legacy drafts in history and rejects incompatible snapshots', () => {
  expect(
    reportPage({
      items: [{ ...header, status: 'LegacySnapshotUnavailable' }],
      page: 1,
      pageSize: 20,
      totalCount: 1,
    }).items,
  ).toHaveLength(1)
  expect(() => readDraft({ ...draft, isTaxReady: true })).toThrow()
  expect(() =>
    readDraft({
      ...draft,
      inputs: {
        ...draft.inputs,
        portfolio: { ...draft.inputs.portfolio, id: 'another' },
      },
    }),
  ).toThrow()
})
it('distinguishes unknown comparisons and restricts blocker links to trade ids', () => {
  const c = {
    reportId: id,
    status: 'CurrentInputsInvalid',
    matchesCurrentInputs: null,
    usesCurrentCalculationVersion: false,
  }
  expect(readComparison(c).status).toBe('CurrentInputsInvalid')
  expect(() => readComparison({ ...c, matchesCurrentInputs: true })).toThrow()
  const row = { tradeId: id, status: 'Pending' }
  expect(rateBlockers(new ApiError(409, 'UnresolvedRates', [row]))).toEqual([
    row,
  ])
  expect(
    rateBlockers(
      new ApiError(409, 'UnresolvedRates', [{ ...row, tradeId: '../invalid' }]),
    ),
  ).toEqual([])
})
