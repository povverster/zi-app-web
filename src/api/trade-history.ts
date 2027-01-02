import { list } from './ledger-values'
import { firstPage, pagingQuery } from './paging'
import { readPeriod, type Period } from './periods'
import { readTrade, validAmount, type Trade } from './trading'
import { isPortfolioId } from './portfolios'

export const tradeSorts = [
  'Date',
  'Symbol',
  'Side',
  'Quantity',
  'Price',
  'Amount',
  'Fee',
  'Rate',
] as const
export type TradeSort = (typeof tradeSorts)[number]
// The newest trades come first. Empty filters are not sent.
export const firstView = {
  ...firstPage,
  sort: 'Date' as TradeSort,
  descending: true,
  instrumentId: '',
  side: '',
  from: '',
  to: '',
  includeSuperseded: false,
}
export type TradeView = typeof firstView
export const tradeQuery = ({ page, size, ...view }: TradeView) =>
  new URLSearchParams(
    Object.entries({ ...pagingQuery({ page, size }), ...view })
      .filter(([, value]) => value !== '')
      .map(([key, value]) => [key, String(value)]),
  ).toString()

export type TradeRow = Trade & {
  symbol: string
  amountUsd: string | null
  rateToUah: string | null
}
export type TradeHistory = {
  items: TradeRow[]
  totalCount: number
  /** The calendar periods with trades. */
  periods: Period[]
  assets: { id: string; symbol: string }[]
}
const amount = (value: unknown, allowZero: boolean) =>
  value === null || (typeof value === 'string' && validAmount(value, allowZero))
export function readTradeHistory(raw: unknown): TradeHistory {
  const r = raw as TradeHistory | null
  const valid =
    r &&
    [r.items, r.assets].every(Array.isArray) &&
    Number.isSafeInteger(r.totalCount) &&
    r.totalCount >= 0 &&
    r.assets.every(
      (row) =>
        typeof row?.id === 'string' &&
        isPortfolioId(row.id) &&
        typeof row.symbol === 'string',
    ) &&
    r.items.every(
      (row) =>
        readTrade(row) &&
        typeof row.symbol === 'string' &&
        amount(row.amountUsd, true) &&
        amount(row.rateToUah, false),
    )
  if (!valid) throw new Error('Invalid trade history')
  return { ...r, periods: list(r.periods, readPeriod) }
}
