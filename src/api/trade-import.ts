import { ApiError } from './client'
import { tradingError } from './trading'

export type ImportedTrade = {
  id: string | null
  symbol: string
  side: 'Buy' | 'Sell'
  executedAtUtc: string
  quantity: string
  unitPriceUsd: string
  feeUsd: string
  brokerTransactionId: string | null
}
export type TradeChange = { current: ImportedTrade; file: ImportedTrade }
export type TradePreview = {
  version: string
  firstTradeAtUtc: string | null
  lastTradeAtUtc: string | null
  currencyExchanges: number
  missingAssets: string[]
  unsupportedTickers: string[]
  added: ImportedTrade[]
  updated: TradeChange[]
  keptCorrections: TradeChange[]
  unchanged: number
  notInFile: ImportedTrade[]
  oversold: string[]
  oversoldAfterReplacement: string[]
}
export type TradeImportResult = {
  added: number
  updated: number
  deleted: number
}

const listOf = (value: unknown, valid: (item: never) => unknown) =>
  Array.isArray(value) && value.every((item) => item && valid(item as never))
const isText = (value: unknown) => typeof value === 'string'
const isTrade = (row: ImportedTrade) =>
  isText(row.symbol) &&
  (row.side === 'Buy' || row.side === 'Sell') &&
  !Number.isNaN(Date.parse(row.executedAtUtc)) &&
  [row.quantity, row.unitPriceUsd, row.feeUsd].every(isText)
const isChange = (row: TradeChange) =>
  row.current && isTrade(row.current) && row.file && isTrade(row.file)

export function readTradePreview(raw: unknown): TradePreview {
  const r = raw as TradePreview | null
  if (
    !r ||
    !isText(r.version) ||
    ![r.currencyExchanges, r.unchanged].every(Number.isInteger) ||
    ![r.missingAssets, r.unsupportedTickers].every((x) => listOf(x, isText)) ||
    ![r.oversold, r.oversoldAfterReplacement].every((x) => listOf(x, isText)) ||
    ![r.added, r.notInFile].every((x) => listOf(x, isTrade)) ||
    ![r.updated, r.keptCorrections].every((x) => listOf(x, isChange))
  )
    throw new Error('Invalid trade preview')
  return r
}
export function readTradeImport(raw: unknown): TradeImportResult {
  const r = raw as TradeImportResult | null
  if (!r || ![r.added, r.updated, r.deleted].every(Number.isInteger))
    throw new Error('Invalid import result')
  return r
}
export function tradeImportError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 413) return 'ai.tooLarge'
    switch (error.code) {
      case 'UnsupportedFile':
        return 'ti.unsupportedFile'
      case 'InvalidRow':
        return 'ti.invalidRow'
      case 'NoTrades':
        return 'ti.noTrades'
      case 'NotReady':
      case 'Changed':
        return 'ti.changed'
      case 'Archived':
      case 'InvalidCsrfToken':
        return tradingError(error)
    }
    if ([401, 403, 404].includes(error.status)) return tradingError(error)
  }
  return 'ti.failed'
}
