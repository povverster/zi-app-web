import { ApiError } from './client'
import { readInstrument, tradingError, type Instrument } from './trading'

export type AssetPreview = {
  missing: { symbol: string; name: string | null }[]
  existing: Instrument[]
  unsupportedTickers: string[]
  renamed: { id: string; symbol: string; name: string; fileName: string }[]
  notInFiles: {
    id: string
    symbol: string
    name: string
    isUsed: boolean
    splits: number
  }[]
}
export type AssetImportResult = {
  added: Instrument[]
  renamed: number
  deleted: number
}
const areAssets = (rows: { id: string; symbol: string; name: string }[]) =>
  Array.isArray(rows) &&
  rows.every(
    (row) =>
      row &&
      [row.id, row.symbol, row.name].every((text) => typeof text === 'string'),
  )
// The API and the public proxy both stop at 2 MB. Leave room for the form around the files.
export const maximumUploadBytes = 2 * 1024 * 1024 - 16 * 1024

export function readAssetPreview(raw: unknown): AssetPreview {
  const r = raw as AssetPreview | null
  if (
    !r ||
    !Array.isArray(r.missing) ||
    !r.missing.every(
      (row) =>
        row &&
        typeof row.symbol === 'string' &&
        row.symbol &&
        (row.name === null || typeof row.name === 'string'),
    ) ||
    !Array.isArray(r.existing) ||
    !Array.isArray(r.unsupportedTickers) ||
    !r.unsupportedTickers.every((ticker) => typeof ticker === 'string') ||
    !areAssets(r.renamed) ||
    !r.renamed.every((row) => typeof row.fileName === 'string') ||
    !areAssets(r.notInFiles) ||
    !r.notInFiles.every(
      (row) => typeof row.isUsed === 'boolean' && Number.isInteger(row.splits),
    )
  )
    throw new Error('Invalid asset preview')
  return { ...r, existing: r.existing.map(readInstrument) }
}
export function readAssetImport(raw: unknown): AssetImportResult {
  const r = raw as AssetImportResult | null
  if (
    !r ||
    !Array.isArray(r.added) ||
    ![r.renamed, r.deleted].every(Number.isInteger)
  )
    throw new Error('Invalid import result')
  return { ...r, added: r.added.map(readInstrument) }
}
export function assetImportError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 413) return 'ai.tooLarge'
    switch (error.code) {
      case 'UnsupportedFile':
        return 'ai.unsupportedFile'
      case 'InvalidInput':
        return error.subject ? 'ai.invalidAsset' : 'ai.invalid'
      case 'Duplicate':
        return 'ai.duplicateAsset'
      case 'InUse':
        return 'ai.inUse'
      case 'Changed':
        return 'ai.changed'
      case 'InvalidCsrfToken':
        return tradingError(error)
    }
    if (error.status === 401 || error.status === 403) return tradingError(error)
    if (error.status === 400) return 'ai.invalid'
  }
  return 'ai.failed'
}
