import { expect, it } from 'vitest'
import {
  readSettings,
  validPercent,
  configuredStatus,
  readConfigured,
} from './configured-tax'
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
it('keeps unknown source status separate from a settings change', () => {
  const s = {
    id,
    latestSettingsId: null,
    usesLatestSettings: false,
    sourceStatus: 'SourceUnavailable',
    matchesCurrentSourceInputs: null,
    isTaxReady: false,
  }
  expect(configuredStatus(s)).toMatchObject({
    source: 'SourceUnavailable',
    usesLatest: false,
  })
  expect(() =>
    configuredStatus({ ...s, matchesCurrentSourceInputs: true }),
  ).toThrow()
})
it('rejects mismatched revision years, source portfolio and numeric monetary values', () => {
  const header = {
    id,
    taxYear: 2025,
    portfolioId: id,
    isTaxReady: false,
    createdAtUtc: rates.createdAtUtc,
    calculationVersion: 'fifo',
  }
  const loss = '-10000.00000000000000000000001'
  const sourceReport = {
    ...header,
    status: 'Draft',
    schemaVersion: 'ziapp-draft-report-v1',
    replayThroughUtc: null,
    yearPolicyVersion: 'broker',
    roundingPolicyVersion: 'full',
    inputSha256: 'hash',
    inputs: {
      portfolio: { id, name: 'Test', baseCurrencyCode: 'USD' },
      instruments: [],
      trades: [],
      rates: [],
      splits: [],
    },
    matches: [],
    totals: {
      profitUah: loss,
      profitUsd: '-250',
      grossDifferenceUah: loss,
      grossDifferenceUsd: '-250',
      expensesUah: '0',
      expensesUsd: '0',
    },
  }
  const doc = {
    ...header,
    status: 'UserConfigured',
    schemaVersion: 'ziapp-configured-tax-report-v1',
    incomeScope: 'PortfolioStockEtfSalesOnly',
    dividendStatus: 'NotIncluded',
    sourceSnapshotSha256: 'hash',
    roundingPolicyVersion: 'two',
    settings: rates,
    sourceReport,
    amounts: {
      netProfitUah: loss,
      lossUah: loss,
      taxBaseUah: '0',
      investmentTaxUah: '0.00',
      militaryTaxUah: '0.00',
      totalTaxUah: '0.00',
    },
  }
  expect(readConfigured(doc).amounts.lossUah).toBe(loss)
  expect(() =>
    readConfigured({ ...doc, settings: { ...rates, taxYear: 2024 } }),
  ).toThrow()
  expect(() => readConfigured({ ...doc, portfolioId: 'other' })).toThrow()
  expect(() =>
    readConfigured({ ...doc, amounts: { ...doc.amounts, totalTaxUah: 0 } }),
  ).toThrow()
})
