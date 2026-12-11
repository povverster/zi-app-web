const pid = '00000000-0000-4000-8000-000000000001',
  rid = '00000000-0000-4000-8000-000000000002'
const base = '/portfolios/' + pid + '/tax-reports'
const header = {
  id: rid,
  portfolioId: pid,
  taxYear: 2025,
  createdAtUtc: '2026-01-05T14:00:00Z',
  calculationVersion: 'fifo-uah-v2-remaining-cost',
  isTaxReady: false,
  status: 'Draft',
}
const portfolio = {
  id: pid,
  name: 'Saved portfolio',
  baseCurrencyCode: 'USD',
  isArchived: false,
  createdAtUtc: '2025-01-01T14:00:00Z',
}
const draft = {
  ...header,
  replayThroughUtc: null,
  schemaVersion: 'ziapp-draft-report-v1',
  yearPolicyVersion: 'broker-calendar-year-v1',
  roundingPolicyVersion: 'full-decimal-no-filing-rounding-v1',
  inputSha256: 'F'.repeat(64),
  inputs: { portfolio, instruments: [], rates: [], trades: [], splits: [] },
  matches: [],
  totals: {
    grossDifferenceUsd: '0',
    grossDifferenceUah: '0',
    expensesUsd: '0',
    expensesUah: '0',
    profitUsd: '0',
    profitUah: '0',
  },
}
export { pid, rid, base, header, portfolio, draft }
