import { expect, it } from 'vitest'
import { readHoldings, readSplit, validRatio } from './holdings'
const id = '00000000-0000-4000-8000-000000000001'
const totals = {
  grossDifferenceUsd: '-1',
  grossDifferenceUah: '-2',
  expensesUsd: '0',
  expensesUah: '0',
  profitUsd: '-1',
  profitUah: '-2',
}
const instrument = {
  id,
  symbol: 'T',
  name: 'Test',
  type: 'Stock',
  currencyCode: 'USD',
  isin: null,
}
const trade = {
  id,
  side: 'Buy',
  executedAtUtc: '2024-12-31T12:00:00Z',
  executedAtOriginal: null,
  rateToUah: '40.000000000001',
}
const position = {
  instrument,
  quantity: '9007199254740993.000000000001',
  status: 'Complete',
  splits: [],
  trades: [trade],
  rateBlockers: [],
  openLots: [],
  realizedMatches: [],
  realizedTotals: totals,
}
const result = {
  portfolioId: id,
  asOfUtc: '2025-01-01T00:00:00Z',
  calculationVersion: 'v2',
  isTaxReady: false,
  isComplete: true,
  positions: [position],
  realizedTotals: totals,
}
it('preserves signed and high precision FIFO amounts as strings', () => {
  const precise = '-0.0000000000000000000000000001'
  const parsed = readHoldings({
    ...result,
    realizedTotals: { ...totals, profitUah: precise },
  })
  expect(parsed.realizedTotals?.profitUah).toBe(precise)
  expect(parsed.positions[0]?.quantity).toBe('9007199254740993.000000000001')
  expect(() =>
    readHoldings({ ...result, realizedTotals: { ...totals, profitUsd: -1 } }),
  ).toThrow()
})
it('preserves missing versus zero and rejects inconsistent partial results', () => {
  const pending = {
    ...position,
    status: 'PendingRates',
    rateBlockers: [{ tradeId: id, status: 'LinkedUnverified' }],
    openLots: null,
    realizedMatches: null,
    realizedTotals: null,
  }
  const mixed = {
    ...result,
    isComplete: false,
    positions: [position, pending],
    realizedTotals: null,
  }
  expect(readHoldings(mixed).realizedTotals).toBeNull()
  expect(readHoldings(mixed).positions[0]?.realizedTotals).toEqual(totals)
  expect(readHoldings(mixed).positions[1]?.rateBlockers[0]?.trade).toEqual(
    trade,
  )
  // A trade without a name, or with a wrong one, is not shown.
  for (const trades of [
    [],
    [{ ...trade, side: 'Hold' }],
    [{ ...trade, rateToUah: 40 }],
  ])
    expect(() =>
      readHoldings({ ...mixed, positions: [{ ...pending, trades }] }),
    ).toThrow()
  expect(() => readHoldings({ ...mixed, realizedTotals: totals })).toThrow()
  expect(() =>
    readHoldings({ ...mixed, positions: [{ ...pending, openLots: [] }] }),
  ).toThrow()
})
it('compares split ratios without rounding or float conversion', () => {
  expect(validRatio('2', '1')).toBe(true)
  expect(validRatio('1', '3')).toBe(true)
  expect(validRatio('01.0', '1.00')).toBe(false)
  expect(validRatio('2', '0')).toBe(false)
  expect(
    validRatio(
      '9007199254740993.000000000001',
      '9007199254740993.000000000002',
    ),
  ).toBe(true)
})
it('preserves nullable original split provenance', () => {
  const raw = {
    id,
    instrumentId: id,
    fifoOrderId: id,
    effectiveAtUtc: result.asOfUtc,
    effectiveAtOriginal: null,
    numerator: '1',
    denominator: '3',
    sourceReference: null,
    recordedByAccountId: null,
    recordedAtUtc: null,
    previousSplitId: null,
    correctionReason: null,
    isSuperseded: false,
  }
  expect(readSplit(raw).effectiveAtOriginal).toBeNull()
  expect(() => readSplit({ ...raw, numerator: 1 })).toThrow()
})
